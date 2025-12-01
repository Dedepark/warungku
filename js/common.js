// Initialize Supabase with provided credentials
const supabaseUrl = 'https://lpcjhnxutjdgbmrzmivd.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY2pobnh1dGpkZ2JtcnptaXZkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM5MzY1ODAsImV4cCI6MjA3OTUxMjU4MH0.HOxsjEvDkmE-5Js_VbxIjl2sGGx-DT-AOul5XEKdrJo';
const supabase = window.supabase.createClient(supabaseUrl, supabaseKey);

// Current user
let currentUser = null;

// Data
let allItems = [];
let allCategories = [];

// Notification sounds
const notificationSounds = {
    success: 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoAAAAA=',
    error: 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoAAAAA=',
    warning: 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoAAAAA='
};

// Check if user is authenticated
async function checkAuth() {
    try {
        // First check if there's a session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
            console.error('Error checking session:', sessionError);
            return false;
        }
        
        if (session) {
            // If there's a session, get the user
            currentUser = session.user;
            console.log('User is authenticated:', currentUser);
            return true;
        } else {
            // No session, return false
            console.log('No session found');
            return false;
        }
    } catch (error) {
        console.error('Error in checkAuth:', error);
        return false;
    }
}

// Handle logout
async function handleLogout() {
    try {
        const { error } = await supabase.auth.signOut();
        
        if (error) throw error;
        
        currentUser = null;
        showToast('Logout berhasil', 'success');
        
        // Redirect to login page
        window.location.href = 'login.html';
    } catch (error) {
        showToast(error.message || 'Logout gagal', 'error');
    }
}

// Ensure user profile exists in our 'users' table
async function ensureUserProfile() {
    if (!currentUser) return;
    
    try {
        // Check if profile already exists
        const { data, error } = await supabase
            .from('users')
            .select('id')
            .eq('id', currentUser.id)
            .single();
        
        if (error && error.code === 'PGRST116') {
            // Profile doesn't exist, create it
            const { error: insertError } = await supabase.from('users').insert([
                {
                    id: currentUser.id,
                    name: currentUser.user_metadata?.name || 'Pengguna',
                    email: currentUser.email
                }
            ]);
            
            if (insertError) {
                console.error('Error creating user profile:', insertError);
            } else {
                console.log('User profile created successfully');
            }
        } else if (error) {
            console.error('Error checking user profile:', error);
        }
    } catch (error) {
        console.error('Error in ensureUserProfile:', error);
    }
}

// Ensure default categories exist for current user
async function ensureDefaultCategories() {
    if (!currentUser) return;
    
    try {
        // Check if user has any categories
        const { data, error } = await supabase
            .from('categories')
            .select('id')
            .eq('user_id', currentUser.id)
            .limit(1);
        
        if (error) throw error;
        
        // If no categories exist, create default ones
        if (data.length === 0) {
            const defaultCategories = [
                { name: 'Penjualan Barang', type: 'income' },
                { name: 'Jasa', type: 'income' },
                { name: 'Lainnya', type: 'income' },
                { name: 'Pembelian Barang', type: 'expense' },
                { name: 'Operasional', type: 'expense' },
                { name: 'Gaji', type: 'expense' },
                { name: 'Listrik & Air', type: 'expense' },
                { name: 'Sewa', type: 'expense' },
                { name: 'Lainnya', type: 'expense' }
            ];
            
            for (const category of defaultCategories) {
                await supabase
                    .from('categories')
                    .insert({
                        ...category,
                        user_id: currentUser.id
                    });
            }
            console.log('Default categories created successfully');
        }
    } catch (error) {
        console.error('Error ensuring default categories:', error);
    }
}

// Load user data
async function loadUserData() {
    if (!currentUser) return;
    
    try {
        // Ensure profile and categories exist first
        await ensureUserProfile();
        await ensureDefaultCategories();
        
        // Get user profile from our users table
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', currentUser.id)
            .single();
        
        if (error && error.code !== 'PGRST116') {
            // Error other than "no rows returned"
            console.error('Error loading user profile:', error);
        }
        
        // Update profile info
        const userName = data?.name || currentUser.user_metadata?.name || 'Pengguna';
        const userEmail = data?.email || currentUser.email;
        
        if (document.getElementById('profileName')) {
            document.getElementById('profileName').textContent = userName;
        }
        if (document.getElementById('profileEmail')) {
            document.getElementById('profileEmail').textContent = userEmail;
        }
        
        // Load categories
        await loadCategories();
        
        // Load items
        await loadItemsData();
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

// Load items data for autocomplete
async function loadItemsData() {
    try {
        const { data, error } = await supabase
            .from('items')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('name');
        
        if (error) throw error;
        
        allItems = data;
    } catch (error) {
        console.error('Error loading items data:', error);
    }
}

// Load categories
async function loadCategories() {
    try {
        const { data, error } = await supabase
            .from('categories')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('name');
        
        if (error) throw error;
        
        allCategories = data;
        
        // Populate category dropdowns
        const incomeCategorySelect = document.getElementById('transactionCategory');
        const expenseCategorySelect = document.getElementById('expenseCategory');
        
        if (incomeCategorySelect) {
            incomeCategorySelect.innerHTML = '<option value="">Pilih Kategori</option>';
            
            data.filter(c => c.type === 'income').forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = category.name;
                incomeCategorySelect.appendChild(option);
            });
        }
        
        if (expenseCategorySelect) {
            expenseCategorySelect.innerHTML = '<option value="">Pilih Kategori</option>';
            
            data.filter(c => c.type === 'expense').forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = category.name;
                expenseCategorySelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

// Show loading spinner
function showLoading(type) {
    const spinnerId = type + 'Spinner';
    const textId = type + 'BtnText';
    const spinner = document.getElementById(spinnerId);
    const text = document.getElementById(textId);
    
    if (spinner) {
        spinner.classList.remove('hide');
    }
    if (text) {
        text.textContent = 'Memproses...';
    }
}

// Hide loading spinner
function hideLoading(type) {
    const spinnerId = type + 'Spinner';
    const textId = type + 'BtnText';
    const spinner = document.getElementById(spinnerId);
    const text = document.getElementById(textId);
    
    if (spinner) {
        spinner.classList.add('hide');
    }
    
    // Reset button text based on type
    if (text) {
        switch (type) {
            case 'login':
                text.textContent = 'Masuk';
                break;
            case 'register':
                text.textContent = 'Daftar';
                break;
            case 'saveTransaction':
                text.textContent = 'Simpan';
                break;
            case 'saveItem':
                text.textContent = 'Simpan';
                break;
            default:
                text.textContent = 'Simpan';
        }
    }
}

// Show toast notification
function showToast(message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    if (!container) return;
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    container.appendChild(notification);
    
    // Play notification sound - PERBAIKAN DI SINI
    try {
        if (notificationSounds[type]) {
            const audio = new Audio(notificationSounds[type]);
            audio.play();
        }
    } catch (e) {
        // Abaikan error suara, ini bukan fitur krusial
        console.log('Could not play notification sound.');
    }
    
    // Show notification
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    // Hide notification after 3 seconds
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            if (container.contains(notification)) {
                container.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Format currency
function formatCurrency(amount, format = 'full') {
    if (format === 'short') {
        if (amount >= 1000000) {
            return (amount / 1000000).toFixed(1) + 'jt';
        } else if (amount >= 1000) {
            return (amount / 1000).toFixed(0) + 'k';
        } else {
            return amount.toString();
        }
    } else {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount);
    }
}

// Format date
function formatDate(dateString, format = 'full') {
    const date = new Date(dateString);
    
    // Gunakan format angka untuk semua jenis: DD/MM/YYYY
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    
    return `${day}/${month}/${year}`;
}

// Format currency
function formatCurrency(amount, format = 'full') {
    if (format === 'short') {
        if (amount >= 1000000000) { // 1 Miliar atau lebih
            const miliar = amount / 1000000000;
            // Cek jika bilangan bulat, jika tidak tampilkan 1 desimal
            return (miliar % 1 === 0 ? miliar.toFixed(0) : miliar.toFixed(1)).replace('.', ',') + 'M';
        } else if (amount >= 1000000) { // 1 Juta atau lebih
            const juta = amount / 1000000;
            // Cek jika bilangan bulat, jika tidak tampilkan 1 desimal
            return (juta % 1 === 0 ? juta.toFixed(0) : juta.toFixed(1)).replace('.', ',') + 'JT';
        } else if (amount >= 1000) { // 1 Ribu atau lebih
            const ribu = amount / 1000;
            return ribu.toFixed(0).replace('.', ',') + 'K';
        } else {
            return amount.toString();
        }
    } else {
        // Format penuh dengan pemisah ribuan
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount);
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is authenticated
    checkAuth().then(isAuthenticated => {
        if (!isAuthenticated && !window.location.pathname.includes('login.html') && !window.location.pathname.includes('register.html')) {
            // Redirect to login page if not authenticated and not already on login/register page
            window.location.href = 'login.html';
        }
    });
});