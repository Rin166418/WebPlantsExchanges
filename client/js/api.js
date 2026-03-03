const API = {
    baseUrl: 'http://localhost:3000/api',
    token: localStorage.getItem('token'),

    setToken(token) {
        this.token = token;
        if (token) {
            localStorage.setItem('token', token);
        } else {
            localStorage.removeItem('token');
        }
    },

    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        const config = {
            ...options,
            headers
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Ошибка запроса');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },

    // Аутентификация
    auth: {
        register: (userData) => API.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        }),

        login: (credentials) => API.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        }),

        logout: () => {
            API.setToken(null);
        },

        getProfile: () => API.request('/auth/profile'),
    },

    // Пользователи
    users: {
        getProfile: (id) => API.request(`/users/${id}`),
        updateProfile: (id, data) => API.request(`/users/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
        getStats: (id) => API.request(`/users/${id}/stats`),
    },

    // Растения
    plants: {
        getAll: (filters = {}) => {
            const params = new URLSearchParams(filters).toString();
            return API.request(`/plants${params ? '?' + params : ''}`);
        },
        getById: (id) => API.request(`/plants/${id}`),
        create: (plantData) => API.request('/plants', {
            method: 'POST',
            body: JSON.stringify(plantData)
        }),
        update: (id, plantData) => API.request(`/plants/${id}`, {
            method: 'PUT',
            body: JSON.stringify(plantData)
        }),
        delete: (id) => API.request(`/plants/${id}`, {
            method: 'DELETE'
        }),
        getUserPlants: (userId) => API.request(`/plants/user/${userId}`),
        addToFavorites: (plantId) => API.request(`/plants/${plantId}/favorite`, {
            method: 'POST'
        }),
        removeFromFavorites: (plantId) => API.request(`/plants/${plantId}/favorite`, {
            method: 'DELETE'
        }),
        getFavorites: () => API.request('/plants/favorites'),
    },

    // Предложения
    offers: {
        getAll: (filters = {}) => {
            const params = new URLSearchParams(filters).toString();
            return API.request(`/offers${params ? '?' + params : ''}`);
        },
        getById: (id) => API.request(`/offers/${id}`),
        create: (offerData) => API.request('/offers', {
            method: 'POST',
            body: JSON.stringify(offerData)
        }),
        update: (id, offerData) => API.request(`/offers/${id}`, {
            method: 'PUT',
            body: JSON.stringify(offerData)
        }),
        delete: (id) => API.request(`/offers/${id}`, {
            method: 'DELETE'
        }),
        getUserOffers: (userId) => API.request(`/offers/user/${userId}`),
    },

// Запросы на обмен
exchanges: {
    create: (exchangeData) => API.request('/exchanges', {
        method: 'POST',
        body: JSON.stringify(exchangeData)
    }),
    updateStatus: (id, status) => API.request(`/exchanges/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status })
    }),
    getUserExchanges: () => API.request('/exchanges/my'),
    getById: (id) => API.request(`/exchanges/${id}`),
},

// Запросы на обмен (новая версия)
exchangeRequests: {
    create: (data) => API.request('/exchange-requests', {
        method: 'POST',
        body: JSON.stringify(data)
    }),
    getIncoming: () => API.request('/exchange-requests/incoming'),
    getOutgoing: () => API.request('/exchange-requests/outgoing'),
    accept: (id) => API.request(`/exchange-requests/${id}/accept`, {
        method: 'PUT'
    }),
    reject: (id) => API.request(`/exchange-requests/${id}/reject`, {
        method: 'PUT'
    })
},
    // Уведомления
    notifications: {
        getAll: () => API.request('/notifications'),
        markAsRead: (id) => API.request(`/notifications/${id}/read`, {
            method: 'PUT'
        }),
        markAllAsRead: () => API.request('/notifications/read-all', {
            method: 'PUT'
        }),
        delete: (id) => API.request(`/notifications/${id}`, {
            method: 'DELETE'
        }),
        getUnreadCount: () => API.request('/notifications/unread/count'),
    },

    // Отчеты
    reports: {
        getActiveUsers: (limit = 10) => API.request(`/reports/active-users?limit=${limit}`),
        getPopularPlants: () => API.request('/reports/popular-plants'),
        getExchangeStats: (period = 'month') => API.request(`/reports/exchange-stats?period=${period}`),
    }
};

// Проверка авторизации при загрузке
API.auth.getProfile().catch(() => {
    API.setToken(null);
});
