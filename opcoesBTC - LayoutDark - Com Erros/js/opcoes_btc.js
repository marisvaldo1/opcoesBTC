// Variáveis globais
let operations = [];
let currentBTCPrice = 118928.19;
let currentAsset = 'BTCUSDT';
let autoUpdateInterval = null;
let deleteOperationId = null;
let autoUpdateTime = 30;

const allowedAssets = ['BTCUSDT', 'ETHUSDT'];

// Função para validar ativo
function validateAsset(asset) {
    return allowedAssets.includes(asset.toUpperCase());
}

// Função para formatar ativo (sempre maiúsculo)
function formatAsset(asset) {
    return asset.toUpperCase().replace(/[^A-Z]/g, '');
}

// Funções do Modal de Operação
function openOperationModal(operationId = null) {
    const modal = document.getElementById('operationModal');
    const modalTitle = document.getElementById('modalTitle');
    const saveButton = document.getElementById('saveButton');
    
    if (operationId) {
        // Modo edição
        const operation = operations.find(op => op.id === operationId);
        if (operation) {
            modalTitle.textContent = '✏️ Editar Operação';
            saveButton.textContent = '💾 Atualizar';
            
            // Preencher formulário
            document.getElementById('editOperationId').value = operationId;
            document.getElementById('newAsset').value = operation.asset || 'BTCUSDT';
            document.getElementById('newType').value = operation.type;
            document.getElementById('newStrike').value = operation.strike;
            document.getElementById('newRate').value = operation.annualRate;
            document.getElementById('newDays').value = operation.days;
            document.getElementById('newBtcInvested').value = operation.btcInvested;
            document.getElementById('newBtcPremium').value = operation.btcPremium;
        }
    } else {
        // Modo adição
        modalTitle.textContent = '➕ Adicionar Nova Operação';
        saveButton.textContent = '💾 Salvar';
        
        // Limpar formulário
        document.getElementById('operationForm').reset();
        document.getElementById('editOperationId').value = '';
        document.getElementById('newAsset').value = 'BTCUSDT'; // Valor padrão
    }
    
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
    
    // Adicionar event listener para validação em tempo real
    const assetInput = document.getElementById('newAsset');
    assetInput.addEventListener('input', function() {
        const formattedValue = formatAsset(this.value);
        this.value = formattedValue;
        
        if (formattedValue.length >= 6) {
            if (validateAsset(formattedValue)) {
                this.classList.remove('asset-invalid');
                this.classList.add('asset-valid');
            } else {
                this.classList.remove('asset-valid');
                this.classList.add('asset-invalid');
            }
        } else {
            this.classList.remove('asset-valid', 'asset-invalid');
        }
    });
}

function closeOperationModal() {
    const modal = document.getElementById('operationModal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
    
    // Limpar formulário e classes de validação
    document.getElementById('operationForm').reset();
    document.getElementById('editOperationId').value = '';
    
    const assetInput = document.getElementById('newAsset');
    assetInput.classList.remove('asset-valid', 'asset-invalid');
}

// Manipular envio do formulário
// CONSOLIDAR TODA A INICIALIZAÇÃO EM UM ÚNICO LISTENER
document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚀 Iniciando aplicação...');
    
    try {
        // 1. Aguardar database estar disponível
        while (!window.database) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        // 2. Aguardar inicialização do database
        if (!window.database.initialized) {
            await window.database.initialize();
        }
        
        // 3. Configurar controles de backup
        setupBackupControls();
        
        // 4. Configurar formulário
        const form = document.getElementById('operationForm');
        if (form) {
            form.addEventListener('submit', function(e) {
                e.preventDefault();
                
                const asset = document.getElementById('newAsset').value;
                if (!validateAsset(asset)) {
                    showNotification('❌ Ativo inválido! Use apenas: ' + allowedAssets.join(', '), 'error');
                    return;
                }
                
                const operationId = document.getElementById('editOperationId').value;
                
                if (operationId) {
                    updateOperation();
                } else {
                    addOperation();
                }
            });
        }
        
        // 5. Carregar operações
        await loadOperations();
        
        // 6. Atualizar preço inicial
        await updateCurrentPrice();
        
        console.log('✅ Aplicação inicializada com sucesso');
        
    } catch (error) {
        console.error('❌ Erro na inicialização:', error);
        showNotification('❌ Erro ao inicializar aplicação', 'error');
    }
});

// Carregar operações do banco local
async function loadOperations() {
    try {
        if (!window.database || !window.database.initialized) {
            throw new Error('Database não inicializado');
        }
        
        operations = await window.database.loadOperations();
        updateTable();
        updateSummary();
        console.log(`📊 ${operations.length} operações carregadas`);
    } catch (error) {
        console.error('Erro ao carregar operações:', error);
        showNotification('❌ Erro ao carregar operações', 'error');
    }
}

// Remover a primeira função updateTable() duplicada (linha 161-193)
// Manter apenas a função updateTable() da linha 288
function updateTable() {
    const tbody = document.getElementById('operationsBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';

    operations.forEach(operation => {
        const result = calculateOperationResult(operation);
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td><strong>${operation.asset || 'BTCUSDT'}</strong></td>
            <td><span class="${operation.type.toLowerCase()}">${operation.type}</span></td>
            <td>$${operation.strike.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
            <td>${operation.annualRate.toFixed(2)}%</td>
            <td>${operation.days}</td>
            <td>${operation.btcInvested.toFixed(8)}</td>
            <td>${operation.btcPremium.toFixed(8)}</td>
            <td>$${(operation.btcPremium * currentBTCPrice).toFixed(2)}</td>
            <td class="${result.exercised ? 'profit' : 'neutral'}">${result.exercised ? 'SIM' : 'NÃO'}</td>
            <td class="${result.profitBTC >= 0 ? 'profit' : 'loss'}">${result.profitBTC.toFixed(8)}</td>
            <td class="${result.profitUSDT >= 0 ? 'profit' : 'loss'}">$${result.profitUSDT.toFixed(2)}</td>
            <td class="${result.profitBTC >= 0 ? 'profit' : 'loss'}">${result.profitBTC >= 0 ? 'LUCRO' : 'PREJUÍZO'}</td>
            <td class="${result.returnRate >= 0 ? 'profit' : 'loss'}">${result.returnRate.toFixed(2)}%</td>
            <td class="action-buttons">
                <button class="btn-edit" onclick="openOperationModal(${operation.id})">✏️</button>
                <button class="btn-remove" onclick="openDeleteModal(${operation.id})">🗑️</button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

// Buscar preço da Binance
async function updateCurrentPrice(asset = null) {
    const targetAsset = asset || currentAsset;
    
    try {
        const response = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${targetAsset}`);
        const data = await response.json();
        
        if (data.price) {
            currentBTCPrice = parseFloat(data.price);
            currentAsset = targetAsset;
            
            document.getElementById('currentPrice').value = currentBTCPrice;
            document.getElementById('priceDisplay').textContent = currentBTCPrice.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
            document.getElementById('lastUpdate').textContent = `Última atualização: ${new Date().toLocaleTimeString('pt-BR')} (${targetAsset})`;
            updateTable();
            updateSummary();
            showNotification(`📡 Preço ${targetAsset} atualizado da Binance!`);
        }
    } catch (error) {
        console.error('Erro ao buscar preço da Binance:', error);
        showNotification(`❌ Erro ao buscar preço ${targetAsset} da Binance`, 'error');
    }
}

// Adicionar nova operação
async function addOperation() {
    const asset = document.getElementById('newAsset').value;
    
    const operation = {
        asset: asset,
        type: document.getElementById('newType').value,
        strike: parseFloat(document.getElementById('newStrike').value),
        annualRate: parseFloat(document.getElementById('newRate').value),
        days: parseInt(document.getElementById('newDays').value),
        btcInvested: parseFloat(document.getElementById('newBtcInvested').value),
        btcPremium: parseFloat(document.getElementById('newBtcPremium').value)
    };

    try {
        await database.addOperation(operation);
        showNotification(`✅ Operação ${asset} adicionada com sucesso!`);
        closeOperationModal();
        await loadOperations();
    } catch (error) {
        console.error('Erro ao adicionar operação:', error);
        showNotification('❌ Erro ao adicionar operação', 'error');
    }
}

// Atualizar operação existente
async function updateOperation() {
    const operationId = document.getElementById('editOperationId').value;
    const asset = document.getElementById('newAsset').value;
    
    const operation = {
        id: parseInt(operationId),
        asset: asset,
        type: document.getElementById('newType').value,
        strike: parseFloat(document.getElementById('newStrike').value),
        annualRate: parseFloat(document.getElementById('newRate').value),
        days: parseInt(document.getElementById('newDays').value),
        btcInvested: parseFloat(document.getElementById('newBtcInvested').value),
        btcPremium: parseFloat(document.getElementById('newBtcPremium').value)
    };

    try {
        await database.updateOperation(operation);
        showNotification(`✅ Operação ${asset} atualizada com sucesso!`);
        closeOperationModal();
        await loadOperations();
    } catch (error) {
        console.error('Erro ao atualizar operação:', error);
        showNotification('❌ Erro ao atualizar operação', 'error');
    }
}

// Remover operação
async function removeOperation(id) {
    try {
        await database.deleteOperation(id);
        showNotification('🗑️ Operação removida com sucesso!');
        await loadOperations();
    } catch (error) {
        console.error('Erro ao remover operação:', error);
        showNotification('❌ Erro ao remover operação', 'error');
    }
}

// Atualizar tabela de operações (incluindo coluna do ativo)
function updateTable() {
    const tbody = document.getElementById('operationsBody');
    tbody.innerHTML = '';

    operations.forEach(operation => {
        const result = calculateOperationResult(operation);
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td><span class="${operation.type.toLowerCase()}">${operation.type}</span></td>
            <td>$${operation.strike.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
            <td>${operation.annualRate.toFixed(2)}%</td>
            <td>${operation.days}</td>
            <td>${operation.btcInvested.toFixed(8)}</td>
            <td>${operation.btcPremium.toFixed(8)}</td>
            <td>$${(operation.btcPremium * currentBTCPrice).toFixed(2)}</td>
            <td class="${result.exercised ? 'profit' : 'neutral'}">${result.exercised ? 'SIM' : 'NÃO'}</td>
            <td class="${result.profitBTC >= 0 ? 'profit' : 'loss'}">${result.profitBTC.toFixed(8)}</td>
            <td class="${result.profitUSDT >= 0 ? 'profit' : 'loss'}">$${result.profitUSDT.toFixed(2)}</td>
            <td class="${result.profitBTC >= 0 ? 'profit' : 'loss'}">${result.profitBTC >= 0 ? 'LUCRO' : 'PREJUÍZO'}</td>
            <td class="${result.returnRate >= 0 ? 'profit' : 'loss'}">${result.returnRate.toFixed(2)}%</td>
            <td class="action-buttons">
                <button class="btn-edit" onclick="openOperationModal(${operation.id})">✏️</button>
                <button class="btn-remove" onclick="openDeleteModal(${operation.id})">🗑️</button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

// Função para exibir notificações
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 4000);
}

// Funções do Modal de Exclusão
function openDeleteModal(operationId) {
    deleteOperationId = operationId;
    const modal = document.getElementById('deleteModal');
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeDeleteModal() {
    const modal = document.getElementById('deleteModal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
    deleteOperationId = null;
}

function confirmDelete() {
    if (deleteOperationId) {
        removeOperation(deleteOperationId);
        closeDeleteModal();
    }
}

// Fechar modal ao clicar fora dele
window.onclick = function(event) {
    const operationModal = document.getElementById('operationModal');
    const deleteModal = document.getElementById('deleteModal');
    
    if (event.target === operationModal) {
        closeOperationModal();
    }
    if (event.target === deleteModal) {
        closeDeleteModal();
    }
}

// Substituir a função loadOperations
async function loadOperations() {
    try {
        operations = await window.db.loadOperations();
        updateTable();
        updateSummary();
    } catch (error) {
        console.error('Erro ao carregar operações:', error);
        showNotification('❌ Erro ao carregar operações', 'error');
    }
}

// Substituir a função addOperation
async function addOperation() {
    const asset = document.getElementById('newAsset').value;
    
    const operation = {
        asset: asset,
        type: document.getElementById('newType').value,
        strike: parseFloat(document.getElementById('newStrike').value),
        annualRate: parseFloat(document.getElementById('newRate').value),
        days: parseInt(document.getElementById('newDays').value),
        btcInvested: parseFloat(document.getElementById('newBtcInvested').value),
        btcPremium: parseFloat(document.getElementById('newBtcPremium').value)
    };

    try {
        await window.db.addOperation(operation);
        showNotification(`✅ Operação ${asset} adicionada com sucesso!`);
        closeOperationModal();
        loadOperations();
    } catch (error) {
        console.error('Erro ao adicionar operação:', error);
        showNotification('❌ Erro ao adicionar operação', 'error');
    }
}

// Substituir a função updateOperation
async function updateOperation() {
    const operationId = document.getElementById('editOperationId').value;
    const asset = document.getElementById('newAsset').value;
    
    const operation = {
        asset: asset,
        type: document.getElementById('newType').value,
        strike: parseFloat(document.getElementById('newStrike').value),
        annualRate: parseFloat(document.getElementById('newRate').value),
        days: parseInt(document.getElementById('newDays').value),
        btcInvested: parseFloat(document.getElementById('newBtcInvested').value),
        btcPremium: parseFloat(document.getElementById('newBtcPremium').value)
    };

    try {
        await window.db.updateOperation(operationId, operation);
        showNotification(`✅ Operação ${asset} atualizada com sucesso!`);
        closeOperationModal();
        loadOperations();
    } catch (error) {
        console.error('Erro ao atualizar operação:', error);
        showNotification('❌ Erro ao atualizar operação', 'error');
    }
}

// Substituir a função removeOperation
async function removeOperation(id) {
    try {
        await window.db.deleteOperation(id);
        showNotification('🗑️ Operação removida com sucesso!');
        loadOperations();
    } catch (error) {
        console.error('Erro ao remover operação:', error);
        showNotification('❌ Erro ao remover operação', 'error');
    }
}

// Atualizar preço manualmente
function updateManualPrice() {
    const newPrice = parseFloat(document.getElementById('currentPrice').value);
    if (newPrice > 0) {
        currentBTCPrice = newPrice;
        document.getElementById('priceDisplay').textContent = newPrice.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
        document.getElementById('lastUpdate').textContent = 'Última atualização: Manual';
        updateTable();
        updateSummary();
        showNotification('💰 Preço atualizado manualmente!');
    }
}

// Toggle atualização automática
function toggleAutoUpdate() {
    const checkbox = document.getElementById('autoUpdate');
    const intervalSelect = document.getElementById('autoUpdateInterval');
    
    if (checkbox.checked) {
        // Habilitar o combo de tempo
        intervalSelect.disabled = false;
        
        // Obter o tempo selecionado
        autoUpdateTime = parseInt(intervalSelect.value);
        
        // Iniciar o intervalo
        autoUpdateInterval = setInterval(updateCurrentPrice, autoUpdateTime * 1000);
        showNotification(`🔄 Atualização automática ativada (${autoUpdateTime}s)!`);
        
        // Adicionar listener para mudanças no combo
        intervalSelect.addEventListener('change', function() {
            if (autoUpdateInterval) {
                clearInterval(autoUpdateInterval);
                autoUpdateTime = parseInt(this.value);
                autoUpdateInterval = setInterval(updateCurrentPrice, autoUpdateTime * 1000);
                showNotification(`🔄 Intervalo alterado para ${autoUpdateTime}s`);
            }
        });
    } else {
        // Desabilitar o combo de tempo
        intervalSelect.disabled = true;
        
        // Parar o intervalo
        if (autoUpdateInterval) {
            clearInterval(autoUpdateInterval);
            autoUpdateInterval = null;
        }
        showNotification('⏸️ Atualização automática desativada!');
    }
}

// Função para mostrar/esconder análise detalhada
function toggleDetailedAnalysis() {
    const checkbox = document.getElementById('showDetailedAnalysis');
    const tablesContainer = document.querySelector('.tables-container');
    
    if (checkbox.checked) {
        tablesContainer.classList.remove('hidden');
        showNotification('📊 Análise detalhada exibida');
    } else {
        tablesContainer.classList.add('hidden');
        showNotification('📊 Análise detalhada ocultada');
    }
}

// Atualizar tabela de operações
function updateTable() {
    const tbody = document.getElementById('operationsBody');
    tbody.innerHTML = '';

    operations.forEach(operation => {
        const result = calculateOperationResult(operation);
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td><span class="${operation.type.toLowerCase()}">${operation.type}</span></td>
            <td>$${operation.strike.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
            <td>${operation.annualRate.toFixed(2)}%</td>
            <td>${operation.days}</td>
            <td>${operation.btcInvested.toFixed(8)}</td>
            <td>${operation.btcPremium.toFixed(8)}</td>
            <td>$${(operation.btcPremium * currentBTCPrice).toFixed(2)}</td>
            <td class="${result.exercised ? 'profit' : 'neutral'}">${result.exercised ? 'SIM' : 'NÃO'}</td>
            <td class="${result.profitBTC >= 0 ? 'profit' : 'loss'}">${result.profitBTC.toFixed(8)}</td>
            <td class="${result.profitUSDT >= 0 ? 'profit' : 'loss'}">$${result.profitUSDT.toFixed(2)}</td>
            <td class="${result.profitBTC >= 0 ? 'profit' : 'loss'}">${result.profitBTC >= 0 ? 'LUCRO' : 'PREJUÍZO'}</td>
            <td class="${result.returnRate >= 0 ? 'profit' : 'loss'}">${result.returnRate.toFixed(2)}%</td>
            <td class="action-buttons">
                <button class="btn-edit" onclick="openOperationModal(${operation.id})">✏️</button>
                <button class="btn-remove" onclick="openDeleteModal(${operation.id})">🗑️</button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

// Calcular resultado da operação
function calculateOperationResult(operation) {
    let exercised = false;
    let profitBTC = operation.btcPremium;
    
    if (operation.type === 'CALL' && currentBTCPrice > operation.strike) {
        exercised = true;
        profitBTC = operation.btcPremium - operation.btcInvested;
    } else if (operation.type === 'PUT' && currentBTCPrice < operation.strike) {
        exercised = true;
        profitBTC = operation.btcPremium - operation.btcInvested;
    }
    
    const profitUSDT = profitBTC * currentBTCPrice;
    const returnRate = (profitBTC / operation.btcInvested) * 100;
    
    return { exercised, profitBTC, profitUSDT, returnRate };
}

// Atualizar resumo
function updateSummary() {
    let totalProfitBTC = 0;
    let exercisedCount = 0;
    let profitableOperations = 0;
    
    operations.forEach(operation => {
        const result = calculateOperationResult(operation);
        totalProfitBTC += result.profitBTC;
        
        if (result.exercised) {
            exercisedCount++;
        }
        
        if (result.profitBTC > 0) {
            profitableOperations++;
        }
    });
    
    const totalProfitUSDT = totalProfitBTC * currentBTCPrice;
    const successRate = operations.length > 0 ? (profitableOperations / operations.length) * 100 : 0;
    
    document.getElementById('totalProfitBTC').textContent = totalProfitBTC.toFixed(8);
    document.getElementById('totalProfitUSDT').textContent = `$${totalProfitUSDT.toFixed(2)}`;
    document.getElementById('exercisedCount').textContent = exercisedCount;
    document.getElementById('successRate').textContent = `${successRate.toFixed(1)}%`;
}

// Detectar mudanças na preferência do sistema
if (window.matchMedia) {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addListener(function(e) {
        if (!localStorage.getItem('theme')) {
            const newTheme = e.matches ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', newTheme);
            loadSavedTheme();
        }
    });
}

// 🔧 JavaScript para os controles:
function setupBackupControls() {
    // Download backup
    document.getElementById('downloadBackup')?.addEventListener('click', async () => {
        try {
            const success = await window.database.downloadBackup();
            if (success) {
                showNotification('✅ Backup baixado com sucesso!', 'success');
            } else {
                showNotification('❌ Erro ao baixar backup', 'error');
            }
        } catch (error) {
            console.error('Erro ao baixar backup:', error);
            showNotification('❌ Erro ao baixar backup', 'error');
        }
    });
    
    // Upload backup
    document.getElementById('uploadBackupBtn')?.addEventListener('click', () => {
        document.getElementById('uploadBackup').click();
    });
    
    document.getElementById('uploadBackup')?.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        try {
            const count = await window.database.uploadBackup(file);
            showNotification(`✅ ${count} operações importadas com sucesso!`, 'success');
            
            // Recarregar a tabela
            await loadOperations();
        } catch (error) {
            console.error('Erro ao importar backup:', error);
            showNotification('❌ Erro ao importar backup: ' + error.message, 'error');
        }
        
        // Limpar input
        e.target.value = '';
    });
    
    // Backup manual
    document.getElementById('manualBackup')?.addEventListener('click', async () => {
        try {
            await window.database.exportToJSON();
            showNotification('✅ Backup manual salvo!', 'success');
        } catch (error) {
            console.error('Erro no backup manual:', error);
            showNotification('❌ Erro no backup manual', 'error');
        }
    });
}

// Adicionar chamada para setupBackupControls no DOMContentLoaded
document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚀 Iniciando aplicação...');
    
    try {
        // 1. Aguardar database estar disponível
        while (!window.database) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        // 2. Aguardar inicialização do database
        if (!window.database.initialized) {
            await window.database.initialize();
        }
        
        // 3. Configurar controles de backup
        setupBackupControls();
        
        // 4. Configurar formulário
        const form = document.getElementById('operationForm');
        if (form) {
            form.addEventListener('submit', function(e) {
                e.preventDefault();
                
                const asset = document.getElementById('newAsset').value;
                if (!validateAsset(asset)) {
                    showNotification('❌ Ativo inválido! Use apenas: ' + allowedAssets.join(', '), 'error');
                    return;
                }
                
                const operationId = document.getElementById('editOperationId').value;
                
                if (operationId) {
                    updateOperation();
                } else {
                    addOperation();
                }
            });
        }
        
        // 5. Carregar operações
        await loadOperations();
        
        // 6. Atualizar preço inicial
        await updateCurrentPrice();
        
        console.log('✅ Aplicação inicializada com sucesso');
        
    } catch (error) {
        console.error('❌ Erro na inicialização:', error);
        showNotification('❌ Erro ao inicializar aplicação', 'error');
    }
});
