// Handle login
async function handleLogin() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    if (!email || !password) {
        showToast('Email dan password harus diisi', 'error');
        return;
    }
    
    showLoading('login');
    
    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });
        
        if (error) throw error;
        
        currentUser = data.user;
        
        // Ensure user profile exists after login
        await ensureUserProfile();
        
        showToast('Login berhasil', 'success');
        
        // Redirect to app
        window.location.href = 'app.html';
    } catch (error) {
        showToast(error.message || 'Login gagal', 'error');
    } finally {
        hideLoading('login');
    }
}

// Initialize login page
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is already authenticated
    checkAuth().then(isAuthenticated => {
        if (isAuthenticated) {
            // Redirect to app if already authenticated
            window.location.href = 'app.html';
        }
    });
    
    // Add event listener to login button
    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn) {
        loginBtn.addEventListener('click', handleLogin);
    }
});