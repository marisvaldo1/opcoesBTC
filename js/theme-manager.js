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
        
        // Atualizar ícones - mostrar sol no tema escuro e lua no tema claro
        this.updateThemeIcons(newTheme);
        
        if (typeof showNotification === 'function') {
            const themeText = newTheme === 'light' ? 'claro' : 'escuro';
            const icon = newTheme === 'light' ? '☀️' : '🌙';
            showNotification(`${icon} Tema ${themeText} ativado!`, 'info', 2000);
        }
    }

    updateThemeIcons(theme) {
        const sunIcon = document.querySelector('.theme-toggle .sun-icon');
        const moonIcon = document.querySelector('.theme-toggle .moon-icon');
        
        if (sunIcon && moonIcon) {
            if (theme === 'dark') {
                // Tema escuro: mostrar ícone do sol
                sunIcon.style.display = 'inline-block';
                moonIcon.style.display = 'none';
            } else {
                // Tema claro: mostrar ícone da lua
                sunIcon.style.display = 'none';
                moonIcon.style.display = 'inline-block';
            }
        }
    }

    initializeTheme() {
        // Detectar preferência do sistema se não houver tema salvo
        let savedTheme = localStorage.getItem('theme');
        
        if (!savedTheme) {
            if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
                savedTheme = 'dark';
            } else {
                savedTheme = 'light';
            }
            localStorage.setItem('theme', savedTheme);
        }
        
        document.documentElement.setAttribute('data-theme', savedTheme);
        this.updateThemeIcons(savedTheme);
    }

    // Escutar mudanças na preferência do sistema
    setupSystemThemeListener() {
        if (window.matchMedia) {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            mediaQuery.addListener((e) => {
                // Só mudar automaticamente se o usuário não tiver definido uma preferência
                if (!localStorage.getItem('theme-user-preference')) {
                    const newTheme = e.matches ? 'dark' : 'light';
                    document.documentElement.setAttribute('data-theme', newTheme);
                    this.updateThemeIcons(newTheme);
                }
            });
        }
    }
}

// Instância global do gerenciador de tema
const themeManager = new ThemeManager();

// Função global para compatibilidade
function toggleTheme() {
    // Marcar que o usuário fez uma escolha manual
    localStorage.setItem('theme-user-preference', 'true');
    themeManager.toggleTheme();
    // Adicionar esta linha na função que alterna temas
    if (typeof updateTradingViewTheme === 'function') {
        updateTradingViewTheme();
    }
}

// Inicializar tema ao carregar
document.addEventListener('DOMContentLoaded', function() {
    themeManager.initializeTheme();
    themeManager.setupSystemThemeListener();
});