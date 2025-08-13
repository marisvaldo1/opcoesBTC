// Database Manager usando dbjson - Versão Corrigida
class DatabaseManager {
    constructor() {
        this.db = null;
        this.dbPath = './data/data.json';
        this.initialized = false;
        this.operations = [];
    }

    // Inicializar o banco de dados
    async initialize() {
        try {
            // Verificar se dbjson está disponível globalmente
            if (typeof window.dbjson === 'undefined') {
                console.warn('⚠️ dbjson não encontrado, usando implementação local');
                this.initialized = true;
                await this.loadFromFile();
                return true;
            }
            
            // Usar dbjson se disponível
            const { Database } = window.dbjson;
            this.db = new Database(this.dbPath);
            
            // Carregar dados existentes
            await this.loadFromFile();
            
            this.initialized = true;
            console.log('✅ Database inicializado com sucesso!');
            return true;
        } catch (error) {
            console.error('❌ Erro ao inicializar database:', error);
            // Fallback para implementação local
            this.initialized = true;
            await this.loadFromFile();
            return true;
        }
    }

    // Carregar dados do arquivo JSON
    async loadFromFile() {
        try {
            const response = await fetch(this.dbPath);
            if (response.ok) {
                this.operations = await response.json();
            } else {
                this.operations = [];
            }
        } catch (error) {
            console.warn('Arquivo não encontrado, iniciando com array vazio');
            this.operations = [];
        }
    }

    // Salvar dados no localStorage (sem download automático)
    async saveToStorage() {
        try {
            localStorage.setItem('btc_operations_json', JSON.stringify(this.operations, null, 2));
            console.log('✅ Dados salvos no localStorage');
        } catch (error) {
            console.error('❌ Erro ao salvar no localStorage:', error);
            throw error;
        }
    }

    // Verificar se o banco está inicializado
    ensureInitialized() {
        if (!this.initialized) {
            throw new Error('Database não inicializado. Chame initialize() primeiro.');
        }
    }

    // CREATE - Adicionar nova operação
    async addOperation(operation) {
        this.ensureInitialized();
        
        try {
            // Gerar ID único se não fornecido
            if (!operation.id) {
                operation.id = Date.now();
            }
            
            // Adicionar timestamps
            operation.createdAt = operation.createdAt || new Date().toISOString();
            operation.updatedAt = new Date().toISOString();
            
            // Adicionar operação ao array local
            this.operations.push(operation);
            
            // Salvar no localStorage (sem download)
            await this.saveToStorage();
            
            console.log(`✅ Operação ${operation.id} adicionada com sucesso!`);
            return operation;
        } catch (error) {
            console.error('❌ Erro ao adicionar operação:', error);
            throw error;
        }
    }

    // READ - Buscar todas as operações
    async getAllOperations() {
        this.ensureInitialized();
        return [...this.operations]; // Retornar cópia do array
    }

    // READ - Buscar operação por ID
    async getOperationById(id) {
        this.ensureInitialized();
        return this.operations.find(op => op.id === id) || null;
    }

    // READ - Buscar operações com filtro
    async getOperationsWhere(filterFn) {
        this.ensureInitialized();
        return this.operations.filter(filterFn);
    }

    // UPDATE - Atualizar operação
    async updateOperation(id, updates) {
        this.ensureInitialized();
        
        try {
            const index = this.operations.findIndex(op => op.id === id);
            
            if (index === -1) {
                throw new Error(`Operação com ID ${id} não encontrada`);
            }
            
            // Atualizar operação mantendo dados existentes
            this.operations[index] = {
                ...this.operations[index],
                ...updates,
                id: id, // Garantir que o ID não seja alterado
                updatedAt: new Date().toISOString()
            };
            
            // Salvar no localStorage (sem download)
            await this.saveToStorage();
            
            console.log(`✅ Operação ${id} atualizada com sucesso!`);
            return this.operations[index];
        } catch (error) {
            console.error('❌ Erro ao atualizar operação:', error);
            throw error;
        }
    }

    // DELETE - Remover operação
    async deleteOperation(id) {
        this.ensureInitialized();
        
        try {
            const initialLength = this.operations.length;
            this.operations = this.operations.filter(op => op.id !== id);
            
            if (this.operations.length === initialLength) {
                throw new Error(`Operação com ID ${id} não encontrada`);
            }
            
            // Salvar no localStorage (sem download)
            await this.saveToStorage();
            
            console.log(`✅ Operação ${id} removida com sucesso!`);
            return true;
        } catch (error) {
            console.error('❌ Erro ao remover operação:', error);
            throw error;
        }
    }

    // BACKUP - Exportar dados para JSON (apenas quando solicitado)
    async exportToJSON(filename = null) {
        this.ensureInitialized();
        
        try {
            const dataStr = JSON.stringify(this.operations, null, 2);
            const dataBlob = new Blob([dataStr], {type: 'application/json'});
            
            // Criar link para download
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename || `backup_${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            
            console.log('✅ Backup exportado com sucesso!');
            return true;
        } catch (error) {
            console.error('❌ Erro ao exportar backup:', error);
            throw error;
        }
    }

    // BACKUP - Importar dados de arquivo JSON
    async importFromJSON(file) {
        this.ensureInitialized();
        
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = async (e) => {
                try {
                    const jsonData = JSON.parse(e.target.result);
                    
                    if (!Array.isArray(jsonData)) {
                        throw new Error('Arquivo deve conter um array de operações');
                    }
                    
                    // Validar estrutura básica dos dados
                    for (const item of jsonData) {
                        if (!item.id || !item.asset || !item.type) {
                            throw new Error('Dados inválidos: operações devem ter id, asset e type');
                        }
                    }
                    
                    // Substituir dados atuais
                    this.operations = jsonData;
                    
                    // Salvar no localStorage
                    await this.saveToStorage();
                    
                    console.log(`✅ ${jsonData.length} operações importadas com sucesso!`);
                    resolve(jsonData.length);
                } catch (error) {
                    console.error('❌ Erro ao importar dados:', error);
                    reject(error);
                }
            };
            
            reader.onerror = () => {
                reject(new Error('Erro ao ler arquivo'));
            };
            
            reader.readAsText(file);
        });
    }

    // UTILITY - Limpar todos os dados
    async clearAll() {
        this.ensureInitialized();
        
        try {
            this.operations = [];
            await this.saveToStorage();
            console.log('✅ Todos os dados foram limpos!');
            return true;
        } catch (error) {
            console.error('❌ Erro ao limpar dados:', error);
            throw error;
        }
    }

    // UTILITY - Contar operações
    async count() {
        this.ensureInitialized();
        return this.operations.length;
    }

    // BACKUP - Download backup (compatibilidade com código existente)
    async downloadBackup() {
        try {
            await this.exportToJSON();
            return true;
        } catch (error) {
            return false;
        }
    }

    // BACKUP - Upload backup (compatibilidade com código existente)
    async uploadBackup(file) {
        return await this.importFromJSON(file);
    }
}

// Criar instância global do database manager
window.database = new DatabaseManager();

// Inicializar automaticamente quando o DOM estiver pronto
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', async () => {
        await window.database.initialize();
    });
} else {
    // DOM já está pronto
    window.database.initialize();
}