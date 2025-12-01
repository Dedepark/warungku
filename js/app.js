// Navigation elements
const navDashboard = document.getElementById('navDashboard');
const navTransactions = document.getElementById('navTransactions');
const navItems = document.getElementById('navItems');
const navProfile = document.getElementById('navProfile');

// Screen elements
const dashboardScreen = document.getElementById('dashboardScreen');
const transactionsScreen = document.getElementById('transactionsScreen');
const itemsScreen = document.getElementById('itemsScreen');
const profileScreen = document.getElementById('profileScreen');

// Show/hide screens
function showScreen(screenName) {
    // Hide all screens
    if (dashboardScreen) dashboardScreen.classList.add('hide');
    if (transactionsScreen) transactionsScreen.classList.add('hide');
    if (itemsScreen) itemsScreen.classList.add('hide');
    if (profileScreen) profileScreen.classList.add('hide');
    
    // Reset nav buttons
    if (navDashboard) {
        navDashboard.classList.remove('text-blue-500');
        navDashboard.classList.add('text-slate-400');
    }
    if (navTransactions) {
        navTransactions.classList.remove('text-blue-500');
        navTransactions.classList.add('text-slate-400');
    }
    if (navItems) {
        navItems.classList.remove('text-blue-500');
        navItems.classList.add('text-slate-400');
    }
    if (navProfile) {
        navProfile.classList.remove('text-blue-500');
        navProfile.classList.add('text-slate-400');
    }
    
    // Show selected screen and highlight nav button
    switch (screenName) {
        case 'dashboard':
            if (dashboardScreen) dashboardScreen.classList.remove('hide');
            if (navDashboard) {
                navDashboard.classList.remove('text-slate-400');
                navDashboard.classList.add('text-blue-500');
            }
            // Load dashboard data if function exists
            if (typeof loadDashboardData === 'function') {
                loadDashboardData();
            }
            break;
        case 'transactions':
            if (transactionsScreen) transactionsScreen.classList.remove('hide');
            if (navTransactions) {
                navTransactions.classList.remove('text-slate-400');
                navTransactions.classList.add('text-blue-500');
            }
            // Load transactions if function exists
            if (typeof loadTransactions === 'function') {
                loadTransactions();
            }
            break;
        case 'items':
            if (itemsScreen) itemsScreen.classList.remove('hide');
            if (navItems) {
                navItems.classList.remove('text-slate-400');
                navItems.classList.add('text-blue-500');
            }
            // Load items if function exists
            if (typeof loadItems === 'function') {
                loadItems();
            }
            break;
        case 'profile':
            if (profileScreen) profileScreen.classList.remove('hide');
            if (navProfile) {
                navProfile.classList.remove('text-slate-400');
                navProfile.classList.add('text-blue-500');
            }
            // Load profile if function exists
            if (typeof loadProfile === 'function') {
                loadProfile();
            }
            break;
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is authenticated
    checkAuth().then(isAuthenticated => {
        if (!isAuthenticated) {
            // Redirect to login page if not authenticated
            window.location.href = 'login.html';
            return;
        }
        
        // Load user data
        loadUserData();
        
        // Show dashboard by default
        showScreen('dashboard');
        
        // Add event listeners to navigation buttons
        if (navDashboard) {
            navDashboard.addEventListener('click', () => showScreen('dashboard'));
        }
        if (navTransactions) {
            navTransactions.addEventListener('click', () => showScreen('transactions'));
        }
        if (navItems) {
            navItems.addEventListener('click', () => showScreen('items'));
        }
        if (navProfile) {
            navProfile.addEventListener('click', () => showScreen('profile'));
        }
        
        // Add event listener to logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', handleLogout);
        }
        
        // Add event listener to profile button
        const profileBtn = document.getElementById('profileBtn');
        if (profileBtn) {
            profileBtn.addEventListener('click', () => showScreen('profile'));
        }
    });
});