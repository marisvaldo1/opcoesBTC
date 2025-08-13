// Variáveis globais
let operations = [];
let currentBTCPrice = 116567.98;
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
            saveButton.onclick = () => updateOperation();
            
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
        saveButton.onclick = () => addOperation();
        
        // Limpar formulário
        document.getElementById('operationForm').reset();
        document.getElementById('editOperationId').value = '';
        document.getElementById('newAsset').value = 'BTCUSDT';
    }
    
    modal.classList.add('show');
    modal.style.display = 'flex';
}

function closeOperationModal() {
    const modal = document.getElementById('operationModal');
    modal.classList.remove('show');
    setTimeout(() => {
        modal.style.display = 'none';
    }, 300);
    
    // Limpar formulário
    document.getElementById('operationForm').reset();
}

// Carregar operações do banco local
// Substituir as funções de manipulação de dados

// Carregar operações usando dbjson
async function loadOperations() {
    try {
        // Aguardar inicialização do database se necessário
        if (!window.database.initialized) {
            await window.database.initialize();
        }
        
        // Carregar operações do dbjson
        operations = await window.database.getAllOperations();
        
        updateTable();
        updateSummary();
        console.log(`📊 ${operations.length} operações carregadas via dbjson`);
    } catch (error) {
        console.error('Erro ao carregar operações:', error);
        
        // Fallback para método anterior em caso de erro
        try {
            operations = await loadOperationsFromJSON();
            updateTable();
            updateSummary();
            console.log(`📊 ${operations.length} operações carregadas via fallback`);
        } catch (fallbackError) {
            console.error('Erro no fallback:', fallbackError);
            if (typeof showNotification === 'function') {
                showNotification('❌ Erro ao carregar operações', 'error');
            }
        }
    }
}

// Adicionar operação usando dbjson
async function addOperation() {
    const asset = formatAsset(document.getElementById('newAsset').value);
    const type = document.getElementById('newType').value;
    const strike = parseFloat(document.getElementById('newStrike').value);
    const annualRate = parseFloat(document.getElementById('newRate').value);
    const days = parseInt(document.getElementById('newDays').value);
    const btcInvested = parseFloat(document.getElementById('newBtcInvested').value);
    const btcPremium = parseFloat(document.getElementById('newBtcPremium').value);
    
    if (!validateAsset(asset)) {
        if (typeof showNotification === 'function') {
            showNotification('❌ Ativo não permitido. Use BTCUSDT ou ETHUSDT', 'error');
        }
        return;
    }
    
    const operation = {
        asset,
        type,
        strike,
        annualRate,
        days,
        btcInvested,
        btcPremium,
        status: 'Subscrito',
        exercised: false,
        expiryDate: new Date(Date.now() + (days * 24 * 60 * 60 * 1000)).toISOString(),
        finalPrice: null
    };
    
    try {
        // Usar dbjson para adicionar operação
        const newOperation = await window.database.addOperation(operation);
        
        if (typeof showNotification === 'function') {
            showNotification(`✅ Operação ${asset} adicionada com sucesso!`, 'success');
        }
        closeOperationModal();
        await loadOperations();
    } catch (error) {
        console.error('Erro ao adicionar operação:', error);
        if (typeof showNotification === 'function') {
            showNotification('❌ Erro ao adicionar operação', 'error');
        }
    }
}

// Atualizar operação usando dbjson
async function updateOperation() {
    const operationId = parseInt(document.getElementById('editOperationId').value);
    const asset = formatAsset(document.getElementById('newAsset').value);
    
    const updates = {
        asset: asset,
        type: document.getElementById('newType').value,
        strike: parseFloat(document.getElementById('newStrike').value),
        annualRate: parseFloat(document.getElementById('newRate').value),
        days: parseInt(document.getElementById('newDays').value),
        btcInvested: parseFloat(document.getElementById('newBtcInvested').value),
        btcPremium: parseFloat(document.getElementById('newBtcPremium').value)
    };

    try {
        // Usar dbjson para atualizar operação
        await window.database.updateOperation(operationId, updates);
        
        if (typeof showNotification === 'function') {
            showNotification(`✅ Operação ${asset} atualizada com sucesso!`, 'success');
        }
        closeOperationModal();
        await loadOperations();
    } catch (error) {
        console.error('Erro ao atualizar operação:', error);
        if (typeof showNotification === 'function') {
            showNotification('❌ Erro ao atualizar operação', 'error');
        }
    }
}

// Remover operação usando dbjson
async function removeOperation(id) {
    try {
        // Usar dbjson para remover operação
        await window.database.deleteOperation(id);
        
        if (typeof showNotification === 'function') {
            showNotification('🗑️ Operação removida com sucesso!', 'success');
        }
        await loadOperations();
    } catch (error) {
        console.error('Erro ao remover operação:', error);
        if (typeof showNotification === 'function') {
            showNotification('❌ Erro ao remover operação', 'error');
        }
    }
}

// Manter as funções antigas como fallback
async function loadOperationsFromJSON() {
    try {
        const response = await fetch('./data/data.json');
        if (!response.ok) {
            throw new Error('Arquivo data.json não encontrado');
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Erro ao carregar data.json:', error);
        return [];
    }
}

async function saveOperationsToJSON(operations) {
    try {
        // Como não podemos escrever diretamente no arquivo via JavaScript no navegador,
        // vamos usar localStorage como fallback e fornecer funcionalidade de download
        localStorage.setItem('btc_operations_json', JSON.stringify(operations, null, 2));
        
        // Criar arquivo para download
        const dataStr = JSON.stringify(operations, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        
        // Auto-download do arquivo atualizado
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'data.json';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        if (typeof showNotification === 'function') {
            showNotification('📁 Arquivo data.json atualizado e baixado!', 'info');
        }
    } catch (error) {
        console.error('Erro ao salvar operações:', error);
        throw error;
    }
}

// Modificar a função loadOperations
async function loadOperations() {
    try {
        // Tentar carregar do arquivo JSON primeiro
        operations = await loadOperationsFromJSON();
        
        // Se não conseguir, tentar localStorage como fallback
        if (operations.length === 0) {
            const saved = localStorage.getItem('btc_operations_json') || localStorage.getItem('btc_operations');
            operations = saved ? JSON.parse(saved) : [];
        }
        
        updateTable();
        updateSummary();
        console.log(`📊 ${operations.length} operações carregadas`);
    } catch (error) {
        console.error('Erro ao carregar operações:', error);
        if (typeof showNotification === 'function') {
            showNotification('❌ Erro ao carregar operações', 'error');
        }
    }
}

// Modificar a função addOperation
async function addOperation() {
    const asset = formatAsset(document.getElementById('newAsset').value);
    const type = document.getElementById('newType').value;
    const strike = parseFloat(document.getElementById('newStrike').value);
    const annualRate = parseFloat(document.getElementById('newRate').value);
    const days = parseInt(document.getElementById('newDays').value);
    const btcInvested = parseFloat(document.getElementById('newBtcInvested').value);
    const btcPremium = parseFloat(document.getElementById('newBtcPremium').value);
    
    if (!validateAsset(asset)) {
        if (typeof showNotification === 'function') {
            showNotification('❌ Ativo não permitido. Use BTCUSDT ou ETHUSDT', 'error');
        }
        return;
    }
    
    const operation = {
        id: Date.now(),
        asset,
        type,
        strike,
        annualRate,
        days,
        btcInvested,
        btcPremium,
        status: 'Subscrito',
        exercised: false,
        createdAt: new Date().toISOString(),
        expiryDate: new Date(Date.now() + (days * 24 * 60 * 60 * 1000)).toISOString(),
        finalPrice: null
    };
    
    try {
        operations.push(operation);
        await saveOperationsToJSON(operations);
        
        if (typeof showNotification === 'function') {
            showNotification(`✅ Operação ${asset} adicionada com sucesso!`, 'success');
        }
        closeOperationModal();
        await loadOperations();
    } catch (error) {
        console.error('Erro ao adicionar operação:', error);
        if (typeof showNotification === 'function') {
            showNotification('❌ Erro ao adicionar operação', 'error');
        }
    }
}

// Modificar a função updateOperation
async function updateOperation() {
    const operationId = parseInt(document.getElementById('editOperationId').value);
    const asset = formatAsset(document.getElementById('newAsset').value);
    
    const updatedOperation = {
        id: operationId,
        asset: asset,
        type: document.getElementById('newType').value,
        strike: parseFloat(document.getElementById('newStrike').value),
        annualRate: parseFloat(document.getElementById('newRate').value),
        days: parseInt(document.getElementById('newDays').value),
        btcInvested: parseFloat(document.getElementById('newBtcInvested').value),
        btcPremium: parseFloat(document.getElementById('newBtcPremium').value)
    };

    try {
        const index = operations.findIndex(op => op.id === operationId);
        if (index !== -1) {
            // Manter campos existentes e atualizar apenas os editáveis
            operations[index] = { ...operations[index], ...updatedOperation };
            await saveOperationsToJSON(operations);
        }
        
        if (typeof showNotification === 'function') {
            showNotification(`✅ Operação ${asset} atualizada com sucesso!`, 'success');
        }
        closeOperationModal();
        await loadOperations();
    } catch (error) {
        console.error('Erro ao atualizar operação:', error);
        if (typeof showNotification === 'function') {
            showNotification('❌ Erro ao atualizar operação', 'error');
        }
    }
}

// Modificar a função removeOperation
async function removeOperation(id) {
    try {
        operations = operations.filter(op => op.id !== id);
        await saveOperationsToJSON(operations);
        
        if (typeof showNotification === 'function') {
            showNotification('🗑️ Operação removida com sucesso!', 'success');
        }
        await loadOperations();
    } catch (error) {
        console.error('Erro ao remover operação:', error);
        if (typeof showNotification === 'function') {
            showNotification('❌ Erro ao remover operação', 'error');
        }
    }
}

// Atualizar tabela de operações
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

// Função para exibir notificações
function showNotification(message, type = 'info', duration = 3000) {
    // Remover notificações duplicadas
    const existingNotifications = document.querySelectorAll('.notification-toast');
    existingNotifications.forEach(notification => {
        if (notification.textContent.includes(message.replace(/[🌙☀️✅❌📊]/g, '').trim())) {
            notification.remove();
        }
    });
    
    let notificationContainer = document.getElementById('notification-container');
    if (!notificationContainer) {
        notificationContainer = document.createElement('div');
        notificationContainer.id = 'notification-container';
        notificationContainer.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10000;
            max-width: 350px;
            pointer-events: none;
        `;
        document.body.appendChild(notificationContainer);
    }
    
    const notification = document.createElement('div');
    notification.className = 'notification-toast';
    notification.style.cssText = `
        background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : type === 'warning' ? '#f39c12' : '#3498db'};
        color: white;
        padding: 12px 16px;
        border-radius: 8px;
        margin-bottom: 10px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        animation: slideInNotification 0.3s ease-out;
        pointer-events: auto;
        cursor: pointer;
        font-weight: 500;
    `;
    notification.textContent = message;
    
    // Adicionar estilos de animação se não existirem
    if (!document.getElementById('notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            @keyframes slideInNotification {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOutNotification {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Permitir fechar clicando na notificação
    notification.addEventListener('click', () => {
        notification.style.animation = 'slideOutNotification 0.3s ease-in';
        setTimeout(() => notification.remove(), 300);
    });
    
    notificationContainer.appendChild(notification);
    
    // Auto remover após o tempo especificado
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOutNotification 0.3s ease-in';
            setTimeout(() => notification.remove(), 300);
        }
    }, duration);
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
        if (typeof showNotification === 'function') {
            showNotification('💰 Preço atualizado manualmente!', 'success');
        }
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
        if (typeof showNotification === 'function') {
            showNotification(`🔄 Atualização automática ativada (${autoUpdateTime}s)!`, 'success');
        }
        
        // Adicionar listener para mudanças no combo
        intervalSelect.addEventListener('change', function() {
            if (autoUpdateInterval) {
                clearInterval(autoUpdateInterval);
                autoUpdateTime = parseInt(this.value);
                autoUpdateInterval = setInterval(updateCurrentPrice, autoUpdateTime * 1000);
                if (typeof showNotification === 'function') {
                    showNotification(`🔄 Intervalo alterado para ${autoUpdateTime}s`, 'info');
                }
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
        if (typeof showNotification === 'function') {
            showNotification('⏸️ Atualização automática desativada!', 'info');
        }
    }
}

// Função para alternar análise detalhada com storage
function toggleDetailedAnalysis() {
    const checkbox = document.getElementById('showDetailedAnalysis');
    const section = document.getElementById('detailedAnalysisSection');
    
    if (checkbox.checked) {
        section.style.display = 'block';
        localStorage.setItem('showDetailedAnalysis', 'true');
    } else {
        section.style.display = 'none';
        localStorage.setItem('showDetailedAnalysis', 'false');
    }
}

// Função para carregar estado da análise detalhada
function loadDetailedAnalysisState() {
    const checkbox = document.getElementById('showDetailedAnalysis');
    const section = document.getElementById('detailedAnalysisSection');
    const savedState = localStorage.getItem('showDetailedAnalysis');
    
    // Por padrão desmarcado (false)
    const isChecked = savedState === 'true';
    
    checkbox.checked = isChecked;
    section.style.display = isChecked ? 'block' : 'none';
}

// Detectar mudanças na preferência do sistema
if (window.matchMedia) {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addListener(function(e) {
        if (!localStorage.getItem('theme')) {
            const newTheme = e.matches ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', newTheme);
            if (typeof loadSavedTheme === 'function') {
                loadSavedTheme();
            }
        }
    });
}

// Configurar controles de backup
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

async function updateCurrentPrice(asset = null) {
    const targetAsset = asset || currentAsset;
    
    try {
        const response = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${targetAsset}`);
        const data = await response.json();
        
        if (data.price) {
            currentBTCPrice = parseFloat(data.price);
            document.getElementById('priceDisplay').textContent = currentBTCPrice.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
            document.getElementById('currentPrice').value = currentBTCPrice;
            
            const now = new Date();
            document.getElementById('lastUpdate').textContent = 
                `Última atualização: ${now.toLocaleTimeString('pt-BR')} (${targetAsset})`;
            
            updateTable();
            updateSummary();
            
            if (typeof showNotification === 'function') {
                showNotification(`💰 Cotação atualizada: $${currentBTCPrice.toLocaleString('pt-BR')}`, 'success', 2000);
            }
        }
    } catch (error) {
        console.error('Erro ao buscar preço:', error);
        if (typeof showNotification === 'function') {
            showNotification('❌ Erro ao atualizar cotação da Binance', 'error');
        }
    }
}

function toggleBackupSection() {
    const content = document.getElementById('backupContent');
    const toggleBtn = document.getElementById('backupToggleBtn');
    const icon = document.getElementById('backupToggleIcon');
    
    if (content.classList.contains('collapsed')) {
        // Expandir
        content.classList.remove('collapsed');
        content.classList.add('expanded');
        toggleBtn.classList.add('expanded');
        icon.textContent = '▲'; // Seta para cima quando mostrando
        localStorage.setItem('backupExpanded', 'true');
    } else {
        // Colapsar
        content.classList.remove('expanded');
        content.classList.add('collapsed');
        toggleBtn.classList.remove('expanded');
        icon.textContent = '▼'; // Seta para baixo quando escondido
        localStorage.setItem('backupExpanded', 'false');
    }
}

// Função para carregar estado do backup
function loadBackupState() {
    const content = document.getElementById('backupContent');
    const toggleBtn = document.getElementById('backupToggleBtn');
    const icon = document.getElementById('backupToggleIcon');
    const savedState = localStorage.getItem('backupExpanded');
    
    // Por padrão colapsado (false)
    const isExpanded = savedState === 'true';
    
    if (isExpanded) {
        content.classList.remove('collapsed');
        content.classList.add('expanded');
        toggleBtn.classList.add('expanded');
        icon.textContent = '▲'; // Seta para cima quando mostrando
    } else {
        content.classList.remove('expanded');
        content.classList.add('collapsed');
        toggleBtn.classList.remove('expanded');
        icon.textContent = '▼'; // Seta para baixo quando escondido
    }
}

// Função para alternar seção de análise detalhada
function toggleAnalysisSection() {
    const content = document.getElementById('analysisContent');
    const toggleBtn = document.getElementById('analysisToggleBtn');
    const icon = document.getElementById('analysisToggleIcon');
    
    if (content.classList.contains('collapsed')) {
        // Expandir
        content.classList.remove('collapsed');
        content.classList.add('expanded');
        toggleBtn.classList.add('expanded');
        icon.textContent = '▲'; // Seta para cima quando mostrando
        localStorage.setItem('analysisExpanded', 'true');
    } else {
        // Colapsar
        content.classList.remove('expanded');
        content.classList.add('collapsed');
        toggleBtn.classList.remove('expanded');
        icon.textContent = '▼'; // Seta para baixo quando escondido
        localStorage.setItem('analysisExpanded', 'false');
    }
}

// Função para carregar estado da análise detalhada
function loadAnalysisState() {
    const content = document.getElementById('analysisContent');
    const toggleBtn = document.getElementById('analysisToggleBtn');
    const icon = document.getElementById('analysisToggleIcon');
    const savedState = localStorage.getItem('analysisExpanded');
    
    // Por padrão colapsado (false)
    const isExpanded = savedState === 'true';
    
    if (isExpanded) {
        content.classList.remove('collapsed');
        content.classList.add('expanded');
        toggleBtn.classList.add('expanded');
        icon.textContent = '▲';
    } else {
        content.classList.remove('expanded');
        content.classList.add('collapsed');
        toggleBtn.classList.remove('expanded');
        icon.textContent = '▼';
    }
}

// Atualizar o DOMContentLoaded
document.addEventListener('DOMContentLoaded', async function() {
    try {
        // Carregar estado da análise detalhada
        loadAnalysisState();
        
        // Carregar estado do backup
        loadBackupState();
        
        // Carregar estado do TradingView
        loadTradingViewState();
        
        // Configurar formulário de operação
        // setupOperationForm();
        
        // Carregar operações existentes
        await loadOperations();
        
        // Configurar controles de backup
        setupBackupControls();
        
        // Inicializar tema
        if (typeof initializeTheme === 'function') {
            initializeTheme();
        }
        
        // Atualizar cotação inicial
        updateCurrentPrice();
        
        console.log('Sistema inicializado com sucesso!');
    } catch (error) {
        console.error('Erro ao inicializar sistema:', error);
        showNotification('Erro ao inicializar sistema', 'error');
    }
});

// Variável global para o widget TradingView
let tradingViewWidget = null;

// Função para alternar seção do TradingView
function toggleTradingViewSection() {
    const content = document.getElementById('tradingViewContent');
    const toggleBtn = document.getElementById('tradingViewToggleBtn');
    const icon = document.getElementById('tradingViewToggleIcon');
    
    if (content.classList.contains('collapsed')) {
        // Expandir
        content.classList.remove('collapsed');
        content.classList.add('expanded');
        toggleBtn.classList.add('expanded');
        icon.textContent = '▲'; // Seta para cima quando mostrando
        localStorage.setItem('tradingViewExpanded', 'true');
        
        // Inicializar o widget TradingView quando expandir
        if (!tradingViewWidget) {
            initializeTradingView();
        }
    } else {
        // Colapsar
        content.classList.remove('expanded');
        content.classList.add('collapsed');
        toggleBtn.classList.remove('expanded');
        icon.textContent = '▼'; // Seta para baixo quando escondido
        localStorage.setItem('tradingViewExpanded', 'false');
    }
}

// Função para carregar estado do TradingView
function loadTradingViewState() {
    const content = document.getElementById('tradingViewContent');
    const toggleBtn = document.getElementById('tradingViewToggleBtn');
    const icon = document.getElementById('tradingViewToggleIcon');
    const savedState = localStorage.getItem('tradingViewExpanded');
    
    // Por padrão colapsado (false)
    const isExpanded = savedState === 'true';
    
    if (isExpanded) {
        content.classList.remove('collapsed');
        content.classList.add('expanded');
        toggleBtn.classList.add('expanded');
        icon.textContent = '▲'; // Seta para cima quando mostrando
        
        // Inicializar o widget se estiver expandido
        setTimeout(() => {
            initializeTradingView();
        }, 100);
    } else {
        content.classList.remove('expanded');
        content.classList.add('collapsed');
        toggleBtn.classList.remove('expanded');
        icon.textContent = '▼'; // Seta para baixo quando escondido
    }
}

// Função para inicializar o widget TradingView
function initializeTradingView() {
    if (tradingViewWidget) {
        return; // Widget já inicializado
    }
    
    // Verificar se o script do TradingView já foi carregado
    if (typeof TradingView === 'undefined') {
        // Carregar o script do TradingView
        const script = document.createElement('script');
        script.src = 'https://s3.tradingview.com/tv.js';
        script.onload = function() {
            createTradingViewWidget();
        };
        document.head.appendChild(script);
    } else {
        createTradingViewWidget();
    }
}

// Função para criar o widget TradingView
function createTradingViewWidget() {
    try {
        tradingViewWidget = new TradingView.widget({
            "width": "100%",
            "height": 550,
            "symbol": "BITSTAMP:BTCUSDT",
            "interval": "D",
            "timezone": "Etc/UTC",
            "theme": document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
            "style": "1",
            "locale": "pt",
            "toolbar_bg": "#f1f3f6",
            "enable_publishing": false,
            "hide_side_toolbar": false,
            "allow_symbol_change": true,
            "show_popup_button": true,
            "details": true,
            "popup_width": "1000",
            "popup_height": "650",
            "container_id": "tradingview_chart"
        });
    } catch (error) {
        console.error('Erro ao inicializar TradingView:', error);
    }
}

// Função para atualizar tema do TradingView
function updateTradingViewTheme() {
    if (tradingViewWidget) {
        // Recriar o widget com o novo tema
        tradingViewWidget = null;
        document.getElementById('tradingview_chart').innerHTML = '';
        
        setTimeout(() => {
            if (document.getElementById('tradingViewContent').classList.contains('expanded')) {
                createTradingViewWidget();
            }
        }, 100);
    }
}
