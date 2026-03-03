class AuthManager {
    constructor() {
        this.init();
    }

    init() {
        this.checkAuth();
        this.bindEvents();
        this.updateUI();
    }

    bindEvents() {
        // Форма входа
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.handleLogin();
            });
        }

        // Форма регистрации
        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.handleRegister();
            });
        }

        // Форма выхода
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleLogout();
            });
        }

        // Форма профиля
        const profileForm = document.getElementById('profileForm');
        if (profileForm) {
            profileForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.handleUpdateProfile();
            });
        }

        // Кнопка показа модального окна входа
        const showLoginModal = document.getElementById('showLoginModal');
        if (showLoginModal) {
            showLoginModal.addEventListener('click', () => {
                this.showModal('loginModal');
            });
        }

        // Кнопка показа модального окна регистрации
        const showRegisterModal = document.getElementById('showRegisterModal');
        if (showRegisterModal) {
            showRegisterModal.addEventListener('click', () => {
                this.showModal('registerModal');
            });
        }

        // Переключение между формами входа и регистрации
        const switchToRegister = document.getElementById('switchToRegister');
        if (switchToRegister) {
            switchToRegister.addEventListener('click', (e) => {
                e.preventDefault();
                this.hideModal('loginModal');
                this.showModal('registerModal');
            });
        }

        const switchToLogin = document.getElementById('switchToLogin');
        if (switchToLogin) {
            switchToLogin.addEventListener('click', (e) => {
                e.preventDefault();
                this.hideModal('registerModal');
                this.showModal('loginModal');
            });
        }

        // Закрытие модальных окон по клику на крестик
        document.querySelectorAll('.close-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) {
                    this.hideModal(modal.id);
                }
            });
        });

        // Закрытие модальных окон по клику вне окна
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.hideModal(e.target.id);
            }
        });
    }

    async handleLogin() {
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        if (!email || !password) {
            this.showNotification('Заполните все поля', 'error');
            return;
        }

        try {
            const response = await API.request('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password })
            });

            API.setToken(response.token);
            this.hideModal('loginModal');
            this.showNotification('Успешный вход!', 'success');
            
            document.getElementById('loginEmail').value = '';
            document.getElementById('loginPassword').value = '';
            
            this.updateUI();
            
            if (window.location.pathname.includes('login')) {
                window.location.href = '/profile.html';
            }
        } catch (error) {
            this.showNotification(error.message || 'Ошибка входа', 'error');
        }
    }

    async handleRegister() {
        const username = document.getElementById('registerUsername').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('registerConfirmPassword').value;
        const name = document.getElementById('registerName').value;
        const city = document.getElementById('registerCity').value; // ГОРОД ДОБАВЛЕН

        if (!username || !email || !password || !confirmPassword || !name) {
            this.showNotification('Заполните все поля!', 'error');
            return;
        }

        if (password !== confirmPassword) {
            this.showNotification('Пароли не совпадают', 'error');
            return;
        }

        try {
            const response = await API.request('/auth/register', {
                method: 'POST',
                body: JSON.stringify({
                    username,
                    email,
                    password,
                    name,
                    city // ГОРОД ДОБАВЛЕН
                })
            });

            API.setToken(response.token);
            this.hideModal('registerModal');
            this.showNotification('Регистрация успешна!', 'success');
            
            document.getElementById('registerUsername').value = '';
            document.getElementById('registerEmail').value = '';
            document.getElementById('registerPassword').value = '';
            document.getElementById('registerConfirmPassword').value = '';
            document.getElementById('registerName').value = '';
            document.getElementById('registerCity').value = ''; // Очищаем город
            
            this.updateUI();
            
            window.location.href = '/profile.html';
        } catch (error) {
            this.showNotification(error.message || 'Ошибка регистрации', 'error');
        }
    }

    handleLogout() {
        API.setToken(null);
        this.showNotification('Вы вышли из системы', 'success');
        this.updateUI();
        
        if (window.location.pathname.includes('profile') || 
            window.location.pathname.includes('dashboard')) {
            window.location.href = '/';
        }
    }

    async handleUpdateProfile() {
        const name = document.getElementById('profileName').value;
        const city = document.getElementById('profileCity').value;
        const bio = document.getElementById('profileBio').value;

        try {
            const userData = await API.users.getProfile();
            const response = await API.users.updateProfile(userData.id, {
                name,
                city,
                bio
            });

            this.showNotification('Профиль обновлен', 'success');
            this.loadUserProfile();
        } catch (error) {
            this.showNotification(error.message || 'Ошибка обновления профиля', 'error');
        }
    }

    async checkAuth() {
        if (API.token) {
            try {
                const userData = await API.auth.getProfile();
                this.currentUser = userData;
                return true;
            } catch (error) {
                API.setToken(null);
                this.currentUser = null;
                return false;
            }
        }
        this.currentUser = null;
        return false;
    }

    async updateUI() {
        const isAuthenticated = await this.checkAuth();
        
        const authLinks = document.querySelectorAll('.auth-link');
        const guestLinks = document.querySelectorAll('.guest-link');
        const userInfo = document.getElementById('userInfo');
        const userName = document.getElementById('userName');

        if (isAuthenticated && this.currentUser) {
            authLinks.forEach(el => el.style.display = 'block');
            guestLinks.forEach(el => el.style.display = 'none');
            
            if (userInfo) userInfo.style.display = 'flex';
            if (userName) userName.textContent = this.currentUser.name;
            
            this.loadNotifications();
        } else {
            authLinks.forEach(el => el.style.display = 'none');
            guestLinks.forEach(el => el.style.display = 'block');
            
            if (userInfo) userInfo.style.display = 'none';
        }
    }

    async loadNotifications() {
        try {
            const notifications = await API.notifications.getAll();
            const unreadCount = notifications.filter(n => !n.is_read).length;
            
            const notificationBadge = document.getElementById('notificationBadge');
            if (notificationBadge) {
                if (unreadCount > 0) {
                    notificationBadge.textContent = unreadCount;
                    notificationBadge.style.display = 'inline';
                } else {
                    notificationBadge.style.display = 'none';
                }
            }
            
            this.renderNotifications(notifications);
        } catch (error) {
            console.error('Ошибка загрузки уведомлений:', error);
        }
    }

    renderNotifications(notifications) {
        const notificationList = document.getElementById('notificationList');
        if (!notificationList) return;

        if (notifications.length === 0) {
            notificationList.innerHTML = '<div class="no-notifications">Нет уведомлений</div>';
            return;
        }

        notificationList.innerHTML = notifications.map(notification => `
            <div class="notification-item ${notification.is_read ? 'read' : 'unread'}" 
                 data-id="${notification.id}">
                <div class="notification-title">${notification.title}</div>
                <div class="notification-message">${notification.message}</div>
                <div class="notification-time">${this.formatDate(notification.created_at)}</div>
            </div>
        `).join('');
    }

    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('show');
        }
    }

    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('show');
        }
    }

    showNotification(message, type = 'success') {
        const notification = document.getElementById('notification');
        if (!notification) return;

        notification.textContent = message;
        notification.className = `notification ${type} show`;
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'только что';
        if (diffMins < 60) return `${diffMins} мин назад`;
        if (diffHours < 24) return `${diffHours} ч назад`;
        if (diffDays < 7) return `${diffDays} дн назад`;
        
        return date.toLocaleDateString('ru-RU');
    }

    async loadUserProfile() {
        if (!this.currentUser) return;

        try {
            const userData = await API.users.getProfile(this.currentUser.id);
            const stats = await API.users.getStats(this.currentUser.id);

            const profileName = document.getElementById('profileName');
            const profileEmail = document.getElementById('profileEmail');
            const profileCity = document.getElementById('profileCity');
            const profileBio = document.getElementById('profileBio');
            const profileStats = document.getElementById('profileStats');

            if (profileName) profileName.value = userData.name || '';
            if (profileEmail) profileEmail.value = userData.email || '';
            if (profileCity) profileCity.value = userData.city || '';
            if (profileBio) profileBio.value = userData.bio || '';

            if (profileStats) {
                profileStats.innerHTML = `
                    <div class="stat-item">
                        <div class="stat-value">${stats.plants_count || 0}</div>
                        <div class="stat-label">🌱 Растений</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${stats.offers_count || 0}</div>
                        <div class="stat-label">📦 Предложений</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${stats.exchanges_count || 0}</div>
                        <div class="stat-label">🤝 Обменов</div>
                    </div>
                `;
            }
        } catch (error) {
            console.error('Ошибка загрузки профиля:', error);
        }
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    window.authManager = new AuthManager();
});