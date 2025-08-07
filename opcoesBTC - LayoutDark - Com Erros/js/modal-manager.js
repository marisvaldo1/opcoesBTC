// Gerenciamento de modais com Bootstrap
class ModalManager {
    constructor() {
        this.deleteOperationId = null;
    }

    openOperationModal(operationId = null) {
        const modal = new bootstrap.Modal(document.getElementById('operationModal'));
        const modalTitle = document.getElementById('modalTitle');
        const saveButton = document.getElementById('saveButton');
        
        if (operationId) {
            // Modo edição
            const operation = operations.find(op => op.id === operationId);
            if (operation) {
                modalTitle.innerHTML = '<i class="fas fa-edit me-2"></i>Editar Operação';
                saveButton.innerHTML = '<i class="fas fa-save me-1"></i>Atualizar';
                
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
            modalTitle.innerHTML = '<i class="fas fa-plus me-2"></i>Adicionar Nova Operação';
            saveButton.innerHTML = '<i class="fas fa-save me-1"></i>Salvar';
            
            // Limpar formulário
            document.getElementById('operationForm').reset();
            document.getElementById('editOperationId').value = '';
            document.getElementById('newAsset').value = 'BTCUSDT';
        }
        
        modal.show();
    }

    closeOperationModal() {
        const modal = bootstrap.Modal.getInstance(document.getElementById('operationModal'));
        if (modal) {
            modal.hide();
        }
        
        // Limpar formulário
        document.getElementById('operationForm').reset();
        document.getElementById('editOperationId').value = '';
    }

    openDeleteModal(operationId) {
        this.deleteOperationId = operationId;
        const modal = new bootstrap.Modal(document.getElementById('deleteModal'));
        modal.show();
    }

    closeDeleteModal() {
        const modal = bootstrap.Modal.getInstance(document.getElementById('deleteModal'));
        if (modal) {
            modal.hide();
        }
        this.deleteOperationId = null;
    }

    getDeleteOperationId() {
        return this.deleteOperationId;
    }
}

// Instância global do gerenciador de modais
const modalManager = new ModalManager();

// Funções globais para compatibilidade
function openOperationModal(operationId = null) {
    modalManager.openOperationModal(operationId);
}

function closeOperationModal() {
    modalManager.closeOperationModal();
}

function openDeleteModal(operationId) {
    modalManager.openDeleteModal(operationId);
}

function closeDeleteModal() {
    modalManager.closeDeleteModal();
}

// Variável global para compatibilidade
let deleteOperationId = null;

// Sincronizar com o gerenciador
setInterval(() => {
    deleteOperationId = modalManager.getDeleteOperationId();
}, 100);