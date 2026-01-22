const API_URL = 'http://localhost:3000/users';

// --- 1. CHUYỂN TAB (Login / Register / Forgot) ---
function switchTab(tab) {
    const loginForm = document.getElementById('login-form');
    const regForm = document.getElementById('register-form');
    const forgotForm = document.getElementById('forgot-form');
    
    const tabLogin = document.getElementById('tab-login');
    const tabReg = document.getElementById('tab-register');

    // Ẩn tất cả trước
    loginForm.classList.add('hidden');
    regForm.classList.add('hidden');
    forgotForm.classList.add('hidden');
    
    // Reset trạng thái active của tab
    tabLogin.classList.remove('active');
    tabReg.classList.remove('active');

    if (tab === 'login') {
        loginForm.classList.remove('hidden');
        tabLogin.classList.add('active');
    } else if (tab === 'register') {
        regForm.classList.remove('hidden');
        tabReg.classList.add('active');
    } else if (tab === 'forgot') {
        forgotForm.classList.remove('hidden');
        // Reset form quên mật khẩu về trạng thái ban đầu
        document.getElementById('forgot-form').reset();
        document.getElementById('new-password-area').classList.add('hidden');
        const btn = document.getElementById('btn-forgot-submit');
        btn.innerText = "Kiểm tra thông tin";
        btn.onclick = null; // Reset sự kiện click
    }
}

// --- 2. ĐĂNG KÝ ---
document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const pass = document.getElementById('reg-pass').value;
    const repass = document.getElementById('reg-repass').value;
    const phone = document.getElementById('reg-phone').value;

    if (pass !== repass) { alert('Mật khẩu nhập lại không khớp!'); return; }

    try {
        // Check email tồn tại
        const checkReq = await fetch(`${API_URL}?email=${email}`);
        const checkData = await checkReq.json();
        if (checkData.length > 0) { alert('Email này đã được đăng ký!'); return; }

        const newUser = { 
            id: Date.now().toString(), // Tạo ID ngẫu nhiên
            fullname: name, 
            email, 
            password: pass, 
            phone, 
            role: 'user',
            address: '' // Mặc định rỗng
        };
        
        await fetch(API_URL, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(newUser)
        });
        alert('Đăng ký thành công! Vui lòng đăng nhập.');
        switchTab('login');
    } catch (error) {
        alert("Lỗi kết nối server!");
    }
});

// --- 3. ĐĂNG NHẬP ---
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-pass').value;

    try {
        const res = await fetch(`${API_URL}?email=${email}&password=${pass}`);
        const users = await res.json();

        if (users.length > 0) {
            const user = users[0];
            localStorage.setItem('user_login', JSON.stringify(user));
            alert(`Xin chào ${user.fullname}!`);
            
            if (user.role === 'admin') window.location.href = 'admin.html';
            else window.location.href = 'index.html';
        } else {
            alert('Email hoặc mật khẩu không đúng!');
        }
    } catch (error) {
        alert("Lỗi kết nối server!");
    }
});

// --- 4. XỬ LÝ QUÊN MẬT KHẨU ---
const forgotForm = document.getElementById('forgot-form');
let foundUserId = null; // Biến lưu ID người dùng tìm thấy

forgotForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Nếu đang ở bước 1: Kiểm tra thông tin
    if (document.getElementById('new-password-area').classList.contains('hidden')) {
        const email = document.getElementById('forgot-email').value.trim();
        const phone = document.getElementById('forgot-phone').value.trim();

        try {
            // Tìm user có email VÀ phone khớp
            const res = await fetch(`${API_URL}?email=${email}&phone=${phone}`);
            const users = await res.json();

            if (users.length > 0) {
                // TÌM THẤY USER
                foundUserId = users[0].id; // Lưu ID lại để lát update
                
                // Hiện ô nhập pass mới
                document.getElementById('new-password-area').classList.remove('hidden');
                
                // Khóa ô email và sdt lại không cho sửa
                document.getElementById('forgot-email').disabled = true;
                document.getElementById('forgot-phone').disabled = true;

                // Đổi nút bấm thành "Đổi mật khẩu"
                document.getElementById('btn-forgot-submit').innerText = "Đổi mật khẩu ngay";
                alert("Xác minh thành công! Vui lòng nhập mật khẩu mới.");
            } else {
                alert("Thông tin không chính xác! Vui lòng kiểm tra lại Email và SĐT.");
            }
        } catch (error) {
            alert("Lỗi server!");
        }
    } 
    // Nếu đang ở bước 2: Đổi mật khẩu
    else {
        const newPass = document.getElementById('new-pass').value;
        const newRepass = document.getElementById('new-repass').value;

        if (!newPass) { alert("Vui lòng nhập mật khẩu mới!"); return; }
        if (newPass !== newRepass) { alert("Mật khẩu mới không khớp!"); return; }

        try {
            // Gửi lệnh PATCH để cập nhật password
            await fetch(`${API_URL}/${foundUserId}`, {
                method: 'PATCH',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ password: newPass })
            });

            alert("Đổi mật khẩu thành công! Vui lòng đăng nhập lại.");
            
            // Mở khóa lại form và chuyển về tab login
            document.getElementById('forgot-email').disabled = false;
            document.getElementById('forgot-phone').disabled = false;
            switchTab('login');
        } catch (error) {
            alert("Có lỗi xảy ra khi đổi mật khẩu!");
        }
    }
});