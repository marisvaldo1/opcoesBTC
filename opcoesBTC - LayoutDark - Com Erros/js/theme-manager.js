// Gerenciamento de tema
class ThemeManager {
    constructor() {
        this.initializeTheme();
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        
        // Atualizar ícone
        const icon = document.getElementById('theme-icon');
        if (icon) {
            icon.className = newTheme === 'light' ? 'fas fa-sun' : 'fas fa-moon';
        }
        
        if (typeof showNotification === 'function') {
            showNotification(`🎨 Tema ${newTheme === 'light' ? 'claro' : 'escuro'} ativado!`);
        }
    }

    initializeTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        
        // Atualizar ícone
        const icon = document.getElementById('theme-icon');
        if (icon) {
            icon.className = savedTheme === 'light' ? 'fas fa-sun' : 'fas fa-moon';
        }
    }
}

// Instância global do gerenciador de tema
const themeManager = new ThemeManager();

// Função global para compatibilidade
function toggleTheme() {
    themeManager.toggleTheme();
}

// Inicializar tema ao carregar
document.addEventListener('DOMContentLoaded', function() {
    themeManager.initializeTheme();
});