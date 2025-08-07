// Remover o document.addEventListener('DOMContentLoaded', function() {
// e mover toda a lógica para dentro de uma classe exportável

class BackupManager {
    constructor() {
        this.database = null;
        this.initializeDatabase();
    }

    async initializeDatabase() {
        // Aguardar o database estar disponível
        while (!window.database) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        // Aguardar inicialização
        while (!window.database.initialized) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        this.database = window.database;
    }

    async makeBackup() {
        try {
            if (!this.database) {
                await this.initializeDatabase();
            }
            
            const operations = await this.database.exportData();
            const backup = {
                version: '1.0',
                timestamp: new Date().toISOString(),
                operations: operations
            };
            
            const dataStr = JSON.stringify(backup, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(dataBlob);
            link.download = `opcoes_btc_backup_${new Date().toISOString().split('T')[0]}.json`;
            link.click();
            
            if (typeof showNotification === 'function') {
                showNotification('💾 Backup criado com sucesso!');
            }
        } catch (error) {
            console.error('Erro ao criar backup:', error);
            if (typeof showNotification === 'function') {
                showNotification('❌ Erro ao criar backup', 'error');
            }
        }
    }

    async restoreBackup() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = async (event) => {
            const file = event.target.files[0];
            if (!file) return;
            
            try {
                if (!this.database) {
                    await this.initializeDatabase();
                }
                
                const text = await file.text();
                const backup = JSON.parse(text);
                
                if (!backup.operations || !Array.isArray(backup.operations)) {
                    throw new Error('Formato de backup inválido');
                }
                
                await this.database.importData(backup.operations);
                
                // Recarregar a interface
                if (typeof loadOperations === 'function') {
                    await loadOperations();
                }
                
                if (typeof showNotification === 'function') {
                    showNotification(`🔄 Backup restaurado com sucesso! ${backup.operations.length} operações importadas.`);
                }
            } catch (error) {
                console.error('Erro ao restaurar backup:', error);
                if (typeof showNotification === 'function') {
                    showNotification('❌ Erro ao restaurar backup: ' + error.message, 'error');
                }
            }
        };
        
        input.click();
    }

    async clearAllData() {
        if (confirm('⚠️ ATENÇÃO: Esta ação irá apagar TODOS os dados permanentemente. Deseja continuar?')) {
            try {
                if (!this.database) {
                    await this.initializeDatabase();
                }
                
                await this.database.clearAllOperations();
                
                // Recarregar a interface
                if (typeof loadOperations === 'function') {
                    await loadOperations();
                }
                
                if (typeof showNotification === 'function') {
                    showNotification('🗑️ Todos os dados foram apagados!');
                }
            } catch (error) {
                console.error('Erro ao limpar dados:', error);
                if (typeof showNotification === 'function') {
                    showNotification('❌ Erro ao limpar dados', 'error');
                }
            }
        }
    }
}

// Exportar para uso global
window.BackupManager = BackupManager;