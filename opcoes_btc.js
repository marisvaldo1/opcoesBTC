// Variáveis globais
let operations = [];
let currentBTCPrice = 118928.19;
let autoUpdateInterval = null;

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

// Atualizar preço manualmente
function updateManualPrice() {
    const priceInput = document.getElementById('currentPrice');
    currentBTCPrice = parseFloat(priceInput.value) || 118928.19;
    document.getElementById('priceDisplay').textContent = currentBTCPrice.toFixed(2);
    document.getElementById('lastUpdate').textContent = `Última atualização: ${new Date().toLocaleTimeString()}`;
    showNotification(`✅ Cotação manual atualizada: ${currentBTCPrice.toLocaleString()}`, 'success');
    calculateAll();
}

// Atualizar preço da Binance
async function updateCurrentPrice() {
    const button = document.querySelector('button[onclick="updateCurrentPrice()"]');
    const originalText = button.innerHTML;

    try {
        button.innerHTML = '🔄 Atualizando...';
        button.disabled = true;

        const response = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT');
        if (!response.ok) {
            throw new Error(`Erro na API: ${response.status} - ${response.statusText}`);
        }

        const data = await response.json();
        if (!data.price || isNaN(parseFloat(data.price))) {
            throw new Error('Preço inválido na resposta da API');
        }

        currentBTCPrice = parseFloat(data.price);
        document.getElementById('currentPrice').value = currentBTCPrice.toFixed(2);
        document.getElementById('priceDisplay').textContent = currentBTCPrice.toFixed(2);
        document.getElementById('lastUpdate').textContent = `Última atualização: ${new Date().toLocaleTimeString()}`;
        showNotification(`✅ Cotação atualizada: ${currentBTCPrice.toLocaleString()}`, 'success');
        calculateAll();
    } catch (error) {
        console.error('Erro ao buscar cotação:', error);
        showNotification(`❌ Erro ao atualizar: ${error.message}. Usando cotação manual.`, 'error');
        currentBTCPrice = parseFloat(document.getElementById('currentPrice').value) || 118928.19;
        calculateAll();
    } finally {
        button.innerHTML = originalText;
        button.disabled = false;
    }
}

// Controlar atualização automática
function toggleAutoUpdate() {
    const checkbox = document.getElementById('autoUpdate');

    if (checkbox.checked) {
        // Iniciar atualização automática a cada 30 segundos
        autoUpdateInterval = setInterval(async () => {
            await updateCurrentPrice();
        }, 30000);
        showNotification('🔄 Atualização automática ativada (30s)', 'success');
    } else {
        // Parar atualização automática
        if (autoUpdateInterval) {
            clearInterval(autoUpdateInterval);
            autoUpdateInterval = null;
        }
        showNotification('⏹️ Atualização automática desativada', 'success');
    }
}

// Carregar arquivo Excel
// function loadExcelFile(event) {
//     const file = event.target.files[0];
//     if (!file) return;

//     const reader = new FileReader();
//     reader.onload = function (e) {
//         try {
//             const data = new Uint8Array(e.target.result);
//             const workbook = XLSX.read(data, { type: 'array' });

//             // Buscar pela aba BTC
//             let btcSheet = null;
//             if (workbook.SheetNames.includes('BTC')) {
//                 btcSheet = workbook.Sheets['BTC'];
//             } else {
//                 // Se não encontrar a aba BTC, usar a primeira aba
//                 btcSheet = workbook.Sheets[workbook.SheetNames[0]];
//                 showNotification(`⚠️ Aba 'BTC' não encontrada. Usando aba '${workbook.SheetNames[0]}'`, 'error');
//             }

//             if (!btcSheet) {
//                 throw new Error('Nenhuma aba encontrada no arquivo');
//             }

//             // Converter para JSON
//             const jsonData = XLSX.utils.sheet_to_json(btcSheet, { header: 1 });

//             // Filtrar linhas vazias
//             const filteredData = jsonData.filter(row =>
//                 row && row.length > 0 && row.some(cell => cell !== null && cell !== undefined && cell !== '')
//             );

//             if (filteredData.length < 2) {
//                 throw new Error('Arquivo não contém dados suficientes');
//             }

//             // Encontrar o cabeçalho (primeira linha com dados)
//             let headerRowIndex = 0;
//             for (let i = 0; i < filteredData.length; i++) {
//                 const row = filteredData[i];
//                 if (row.some(cell =>
//                     typeof cell === 'string' &&
//                     (cell.toUpperCase().includes('TIPO') ||
//                         cell.toUpperCase().includes('STRIKE') ||
//                         cell.toUpperCase().includes('CALL') ||
//                         cell.toUpperCase().includes('PUT'))
//                 )) {
//                     headerRowIndex = i;
//                     break;
//                 }
//             }

//             const headers = filteredData[headerRowIndex];
//             const dataRows = filteredData.slice(headerRowIndex + 1);

//             // Mapear colunas automaticamente
//             const columnMapping = findColumnMapping(headers);

//             if (!columnMapping.type || !columnMapping.strike) {
//                 throw new Error('Colunas obrigatórias não encontradas (Tipo e Strike são obrigatórios)');
//             }

//             // Converter dados
//             operations = [];
//             dataRows.forEach((row, index) => {
//                 try {
//                     if (!row || row.length === 0) return;

//                     const operation = {
//                         type: getColumnValue(row, columnMapping.type, '').toString().toUpperCase(),
//                         strike: parseFloat(getColumnValue(row, columnMapping.strike, 0)) || 0,
//                         annualRate: parseFloat(getColumnValue(row, columnMapping.annualRate, 0)) || 0,
//                         days: parseInt(getColumnValue(row, columnMapping.days, 0)) || 0,
//                         btcInvested: parseFloat(getColumnValue(row, columnMapping.btcInvested, 0)) || 0,
//                         btcPremium: parseFloat(getColumnValue(row, columnMapping.btcPremium, 0)) || 0
//                     };

//                     // Validar dados essenciais
//                     if ((operation.type === 'CALL' || operation.type === 'PUT') &&
//                         operation.strike > 0 &&
//                         operation.btcInvested > 0) {
//                         operations.push(operation);
//                     }
//                 } catch (err) {
//                     console.warn(`Erro ao processar linha ${index + 1}:`, err);
//                 }
//             });

//             if (operations.length === 0) {
//                 throw new Error('Nenhuma operação válida encontrada no arquivo');
//             }

//             calculateAll();
//             showNotification(`✅ ${operations.length} operações carregadas do Excel`, 'success');

//         } catch (error) {
//             console.error('Erro ao carregar Excel:', error);
//             showNotification(`❌ Erro ao carregar Excel: ${error.message}`, 'error');
//         }
//     };

//     reader.readAsArrayBuffer(file);
// }

// Função auxiliar para mapear colunas
function findColumnMapping(headers) {
    const mapping = {};

    headers.forEach((header, index) => {
        if (!header) return;

        const headerStr = header.toString().toUpperCase().trim();

        // Mapear colunas baseado em palavras-chave
        if (headerStr.includes('TIPO') || headerStr.includes('TYPE')) {
            mapping.type = index;
        } else if (headerStr.includes('STRIKE')) {
            mapping.strike = index;
        } else if (headerStr.includes('TAXA') || headerStr.includes('JURO') || headerStr.includes('RATE')) {
            mapping.annualRate = index;
        } else if (headerStr.includes('PRAZO') || headerStr.includes('DIAS') || headerStr.includes('DAY')) {
            mapping.days = index;
        } else if (headerStr.includes('INVESTIDO') || headerStr.includes('INVESTED')) {
            mapping.btcInvested = index;
        } else if (headerStr.includes('PREMIO') || headerStr.includes('PREMIUM')) {
            mapping.btcPremium = index;
        }
    });

    return mapping;
}

// Função auxiliar para obter valor da coluna
function getColumnValue(row, columnIndex, defaultValue) {
    if (columnIndex === undefined || columnIndex === null || columnIndex >= row.length) {
        return defaultValue;
    }

    const value = row[columnIndex];
    return (value !== null && value !== undefined) ? value : defaultValue;
}

// Lê os dados para inserir na tela
function loadSampleData() {
    fileData = "data.json"
    fetch(fileData)  // Caminho do arquivo JSON
        .then(response => response.json())
        .then(data => {
            operations = data;  // Atribui os dados carregados à variável operations
            calculateAll();
            showNotification('📊 Dados de exemplo carregados', 'success');
        })
        .catch(error => {
            // console.error('Erro ao carregar o arquivo JSON:', error);
            showNotification('📊 Erro ao carregar os dados', 'error');
        });
}

// Adicionar nova operação
function addOperation() {
    const type = document.getElementById('newType').value;
    const strike = parseFloat(document.getElementById('newStrike').value);
    const rate = parseFloat(document.getElementById('newRate').value);
    const days = parseInt(document.getElementById('newDays').value);
    const btcInvested = parseFloat(document.getElementById('newBtcInvested').value);
    const btcPremium = parseFloat(document.getElementById('newBtcPremium').value);

    if (!strike || !rate || !days || !btcInvested || !btcPremium) {
        showNotification('❌ Por favor, preencha todos os campos', 'error');
        return;
    }

    operations.push({ type, strike, annualRate: rate, days, btcInvested, btcPremium });

    // Limpar campos
    document.getElementById('newStrike').value = '';
    document.getElementById('newRate').value = '';
    document.getElementById('newDays').value = '';
    document.getElementById('newBtcInvested').value = '';
    document.getElementById('newBtcPremium').value = '';

    showNotification('✅ Operação adicionada com sucesso', 'success');
    calculateAll();
}

// Remover operação
function removeOperation(index) {
    operations.splice(index, 1);
    calculateAll();
    showNotification('🗑️ Operação removida', 'success');
}

// Limpar dados
function clearData() {
    operations = [];
    calculateAll();
    showNotification('🗑️ Dados limpos com sucesso', 'success');
}

// Verificar se a operação foi exercida
function isExercised(operation) {
    return operation.type === 'CALL' ? currentBTCPrice > operation.strike : currentBTCPrice < operation.strike;
}

// Calcular lucro
function calculateProfit(operation) {
    const exercised = isExercised(operation);
    let profitBTC = operation.btcPremium;
    let byAndHoldStrategy = true; // Nova variável para controlar a estratégia

    if (exercised) {
        if (operation.type === 'CALL') {
            const btcFromStrike = (operation.strike / currentBTCPrice) * operation.btcInvested;
            profitBTC = btcFromStrike - operation.btcInvested + operation.btcPremium;
            
            // Na estratégia buy and hold, considerar sempre como lucro se exercido
            if (byAndHoldStrategy && profitBTC < 0) {
                profitBTC = Math.abs(profitBTC); // Considerar como positivo
            }
        } else {
            const btcFromPut = operation.btcInvested * (currentBTCPrice / operation.strike);
            profitBTC = btcFromPut - operation.btcInvested + operation.btcPremium;
            
            // Na estratégia buy and hold, considerar sempre como lucro se exercido
            if (byAndHoldStrategy && profitBTC < 0) {
                profitBTC = Math.abs(profitBTC); // Considerar como positivo
            }
        }
    }

    return {
        exercised,
        profitBTC,
        profitUSDT: profitBTC * currentBTCPrice,
        returnRate: (profitBTC / operation.btcInvested) * 100
    };
}

// Calcular tudo
function calculateAll() {
    const tbody = document.getElementById('operationsBody');
    tbody.innerHTML = '';

    let totalProfitBTC = 0;
    let totalProfitUSDT = 0;
    let exercisedCount = 0;
    let profitableOperations = 0;
    let totalInvestedBTC = 0;
    let totalInvestedUSDT = 0;

    operations.forEach((operation, index) => {
        const result = calculateProfit(operation);
        totalProfitBTC += result.profitBTC;
        totalProfitUSDT += result.profitUSDT;
        
        if (result.exercised) {
            // Para operações exercidas, considerar o valor investido normalmente
            totalInvestedBTC += operation.btcInvested;
            totalInvestedUSDT += operation.btcInvested * currentBTCPrice;
            exercisedCount++;
        } else {
            // Para operações não exercidas, subtrair o prêmio do valor investido
            totalInvestedBTC += operation.btcInvested - operation.btcPremium;
            totalInvestedUSDT += (operation.btcInvested - operation.btcPremium) * currentBTCPrice;
        }
        
        if (result.profitBTC > 0) profitableOperations++;

        const row = tbody.insertRow();
        row.className = result.exercised ? 'exercised' : '';
        row.className += operation.type === 'CALL' ? ' call' : ' put';

        row.innerHTML = `
            <td class="${operation.type.toLowerCase()}">${operation.type}</td>
            <td>${operation.strike.toLocaleString()}</td>
            <td>${operation.annualRate.toFixed(2)}%</td>
            <td>${operation.days}</td>
            <td>${operation.btcInvested.toFixed(8)}</td>
            <td>${operation.btcPremium.toFixed(8)}</td>
            <td>${(operation.btcPremium * currentBTCPrice).toFixed(2)}</td>
            <td class="${result.exercised ? 'profit' : 'neutral'}">${result.exercised ? 'SIM' : 'NÃO'}</td>
            <td class="${result.profitBTC >= 0 ? 'profit' : 'loss'}">${result.profitBTC.toFixed(8)}</td>
            <td class="${result.profitUSDT >= 0 ? 'profit' : 'loss'}">${result.profitUSDT.toFixed(2)}</td>
            <td class="${result.profitBTC >= 0 ? 'profit' : 'loss'}">${result.profitBTC >= 0 ? 'LUCRO' : 'PREJUÍZO'}</td>
            <td class="${result.returnRate >= 0 ? 'profit' : 'loss'}">${result.returnRate.toFixed(2)}%</td>
            <td><button onclick="removeOperation(${index})" style="background: #e74c3c; padding: 5px 10px;">❌</button></td>
        `;
    });

    // Calcular preço médio de aquisição (considerando os prêmios)
    const avgPriceUSD = totalInvestedBTC > 0 ? totalInvestedUSDT / totalInvestedBTC : 0;

    // Atualizar resumo
    document.getElementById('totalProfitBTC').textContent = totalProfitBTC.toFixed(8);
    document.getElementById('totalProfitUSDT').textContent = `${totalProfitUSDT.toFixed(2)}`;
    document.getElementById('exercisedCount').textContent = exercisedCount;
    document.getElementById('successRate').textContent = operations.length > 0 ? `${((profitableOperations / operations.length) * 100).toFixed(1)}%` : '0%';
    document.getElementById('avgPriceBTC').textContent = `U$ ${avgPriceUSD.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
}

// Função para mostrar/esconder a análise detalhada
function toggleAnalysisSection() {
    const checkbox = document.getElementById('showAnalysis');
    const analysisSection = document.getElementById('detailedAnalysisSection');
    
    if (checkbox.checked) {
        analysisSection.style.display = 'block';
    } else {
        analysisSection.style.display = 'none';
    }
}

// Inicialização quando a página carrega
document.addEventListener('DOMContentLoaded', function () {
    // Adicionar evento ao checkbox de análise detalhada
    document.getElementById('showAnalysis').addEventListener('change', toggleAnalysisSection);
    
    // Buscar cotação atual
    updateCurrentPrice();
});

// Função para salvar configurações no armazenamento local do navegador
function saveSettings() {
    const settings = {
        operations: operations,
        currentBTCPrice: currentBTCPrice,
        autoUpdate: document.getElementById('autoUpdate').checked
    };

    try {
        localStorage.setItem('opcoesBTC_settings', JSON.stringify(settings));
        showNotification('⚙️ Configurações salvas', 'success');
    } catch (error) {
        console.warn('Não foi possível salvar as configurações:', error);
    }
}

// Função para carregar configurações salvas
function loadSettings() {
    try {
        const saved = localStorage.getItem('opcoesBTC_settings');
        if (saved) {
            const settings = JSON.parse(saved);

            if (settings.operations && Array.isArray(settings.operations)) {
                operations = settings.operations;
            }

            if (settings.currentBTCPrice) {
                currentBTCPrice = settings.currentBTCPrice;
                document.getElementById('currentPrice').value = currentBTCPrice.toFixed(2);
                document.getElementById('priceDisplay').textContent = currentBTCPrice.toFixed(2);
            }

            if (settings.autoUpdate) {
                document.getElementById('autoUpdate').checked = true;
                toggleAutoUpdate();
            }

            calculateAll();
            showNotification('⚙️ Configurações carregadas', 'success');
        }
    } catch (error) {
        console.warn('Não foi possível carregar as configurações:', error);
    }
}

// Função para exportar dados para Excel
function exportToExcel() {
    try {
        // Preparar dados para exportação
        const exportData = [
            ['Tipo', 'Strike', 'Taxa Anual (%)', 'Prazo (dias)', 'Valor Investido BTC', 'Prêmio BTC', 'Prêmio USDT', 'Exercido?', 'Lucro/Prejuízo BTC', 'Lucro/Prejuízo USDT', 'Status', 'Rendimento %']
        ];

        operations.forEach(operation => {
            const result = calculateProfit(operation);
            exportData.push([
                operation.type,
                operation.strike,
                operation.annualRate,
                operation.days,
                operation.btcInvested,
                operation.btcPremium,
                operation.btcPremium * currentBTCPrice,
                result.exercised ? 'SIM' : 'NÃO',
                result.profitBTC,
                result.profitUSDT,
                result.profitBTC >= 0 ? 'LUCRO' : 'PREJUÍZO',
                result.returnRate
            ]);
        });

        // // Criar workbook e worksheet
        // const wb = XLSX.utils.book_new();
        // const ws = XLSX.utils.aoa_to_sheet(exportData);

        // // Adicionar worksheet ao workbook
        // XLSX.utils.book_append_sheet(wb, ws, 'BTC_Opcoes');

        // // Salvar arquivo
        // const filename = `opcoes_btc_${new Date().toISOString().split('T')[0]}.xlsx`;
        // XLSX.writeFile(wb, filename);

        // showNotification('📊 Dados exportados para Excel', 'success');
    } catch (error) {
        console.error('Erro ao exportar:', error);
        showNotification('❌ Erro ao exportar dados', 'error');
    }
}

// Salvar automaticamente quando houver mudanças
function autoSave() {
    saveSettings();
}

// Event listeners para auto-save
window.addEventListener('beforeunload', autoSave);
setInterval(autoSave, 60000); // Auto-save a cada minuto