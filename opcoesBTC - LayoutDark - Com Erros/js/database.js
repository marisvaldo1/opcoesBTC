class SQLiteDatabase {
    constructor() {
        this.db = null;
        this.SQL = null;
        this.initialized = false;
    }

    async initialize() {
        if (this.initialized) return;

        try {
            // Inicializar SQL.js
            this.SQL = await initSqlJs({
                locateFile: file => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`
            });

            // Tentar carregar banco existente do localStorage
            const savedDb = localStorage.getItem('opcoes_btc_db');
            if (savedDb) {
                const uint8Array = new Uint8Array(JSON.parse(savedDb));
                this.db = new this.SQL.Database(uint8Array);
            } else {
                // Criar novo banco
                this.db = new this.SQL.Database();
                this.createTables();
            }

            this.initialized = true;
            console.log('✅ Banco SQLite inicializado com sucesso');
        } catch (error) {
            console.error('❌ Erro ao inicializar banco SQLite:', error);
            throw error;
        }
    }

    createTables() {
        const createTableSQL = `
            CREATE TABLE IF NOT EXISTS operations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                asset TEXT NOT NULL DEFAULT 'BTCUSDT',
                type TEXT NOT NULL,
                strike REAL NOT NULL,
                annualRate REAL NOT NULL,
                days INTEGER NOT NULL,
                btcInvested REAL NOT NULL,
                btcPremium REAL NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `;
        this.db.run(createTableSQL);
        this.saveToLocalStorage();
    }

    saveToLocalStorage() {
        if (!this.db) return;
        
        const data = this.db.export();
        const dataArray = Array.from(data);
        localStorage.setItem('opcoes_btc_db', JSON.stringify(dataArray));
    }

    async loadOperations() {
        if (!this.initialized) await this.initialize();
        
        const stmt = this.db.prepare('SELECT * FROM operations ORDER BY created_at DESC');
        const operations = [];
        
        while (stmt.step()) {
            operations.push(stmt.getAsObject());
        }
        
        stmt.free();
        return operations;
    }

    async addOperation(operation) {
        if (!this.initialized) await this.initialize();
        
        const stmt = this.db.prepare(`
            INSERT INTO operations (asset, type, strike, annualRate, days, btcInvested, btcPremium)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        
        stmt.run([
            operation.asset || 'BTCUSDT',
            operation.type,
            operation.strike,
            operation.annualRate,
            operation.days,
            operation.btcInvested,
            operation.btcPremium
        ]);
        
        stmt.free();
        this.saveToLocalStorage();
    }

    async updateOperation(operation) {
        if (!this.initialized) await this.initialize();
        
        const stmt = this.db.prepare(`
            UPDATE operations 
            SET asset = ?, type = ?, strike = ?, annualRate = ?, days = ?, btcInvested = ?, btcPremium = ?
            WHERE id = ?
        `);
        
        stmt.run([
            operation.asset || 'BTCUSDT',
            operation.type,
            operation.strike,
            operation.annualRate,
            operation.days,
            operation.btcInvested,
            operation.btcPremium,
            operation.id
        ]);
        
        stmt.free();
        this.saveToLocalStorage();
    }

    async deleteOperation(id) {
        if (!this.initialized) await this.initialize();
        
        const stmt = this.db.prepare('DELETE FROM operations WHERE id = ?');
        stmt.run([id]);
        stmt.free();
        this.saveToLocalStorage();
    }

    async clearAllOperations() {
        if (!this.initialized) await this.initialize();
        
        this.db.run('DELETE FROM operations');
        this.saveToLocalStorage();
    }

    async exportData() {
        const operations = await this.loadOperations();
        return operations;
    }

    async importData(operations) {
        try {
            await this.clearAllOperations();
            for (const op of operations) {
                await this.addOperation(op);
            }
            console.log('✅ Dados importados com sucesso');
        } catch (error) {
            console.error('❌ Erro ao importar dados:', error);
            throw error;
        }
    }
    
    verifyPersistence() {
        try {
            const saved = localStorage.getItem('opcoes_btc_db');
            if (saved) {
                console.log('✅ Dados encontrados no localStorage:', Math.round(saved.length/1024), 'KB');
                
                // Testar se consegue recriar o banco
                const binaryString = atob(saved);
                const bytes = new Uint8Array(binaryString.length);
                for (let i = 0; i < binaryString.length; i++) {
                    bytes[i] = binaryString.charCodeAt(i);
                }
                const testDb = new this.SQL.Database(bytes);
                const tables = testDb.exec("SELECT name FROM sqlite_master WHERE type='table';");
                console.log('📊 Tabelas encontradas:', tables.length > 0 ? tables[0].values.flat() : 'nenhuma');
                testDb.close();
                return true;
            } else {
                console.log('❌ Nenhum dado encontrado no localStorage');
                return false;
            }
        } catch (error) {
            console.error('❌ Erro ao verificar persistência:', error);
            return false;
        }
    }
    
    // Método para exportar dados para arquivo físico
    exportToFile() {
        try {
            if (!this.db) {
                throw new Error('Banco não inicializado');
            }
            
            const data = this.db.export();
            const blob = new Blob([data], { type: 'application/x-sqlite3' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = 'opcoes_btc.db';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            console.log('✅ Banco exportado como arquivo físico');
        } catch (error) {
            console.error('❌ Erro ao exportar:', error);
        }
    }
}

// Instância global do banco - CORRIGIR REFERÊNCIA
const database = new SQLiteDatabase();
window.database = database; // Mudança: usar 'database' em vez de 'db'
window.db = database; // Manter compatibilidade

// Inicialização automática
(async function() {
    try {
        await database.initialize();
        console.log('✅ Database inicializado automaticamente');
    } catch (error) {
        console.error('❌ Erro na inicialização automática:', error);
    }
})();