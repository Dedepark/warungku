// Handle registration
async function handleRegister() {
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    
    if (!name || !email || !password) {
        showToast('Semua field harus diisi', 'error');
        return;
    }
    
    showLoading('register');
    
    try {
        // 1. Sign up user
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    name
                }
            }
        });
        
        if (error) throw error;
        
        // 2. Sign in user immediately (since we're not using email confirmation)
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password
        });
        
        if (signInError) throw signInError;
        
        currentUser = signInData.user;
        
        // 3. Create user profile and default categories
        await ensureUserProfile();
        await ensureDefaultCategories();
        
        showToast('Registrasi berhasil', 'success');
        
        // Redirect to app
        window.location.href = 'app.html';
    } catch (error) {
        showToast(error.message || 'Registrasi gagal', 'error');
    } finally {
        hideLoading('register');
    }
}

// Initialize register page
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is already authenticated
    checkAuth().then(isAuthenticated => {
        if (isAuthenticated) {
            // Redirect to app if already authenticated
            window.location.href = 'app.html';
        }
    });
    
    // Add event listener to register button
    const registerBtn = document.getElementById('registerBtn');
    if (registerBtn) {
        registerBtn.addEventListener('click', handleRegister);
    }
});