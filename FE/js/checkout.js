// --- checkout.js ---

const user = JSON.parse(localStorage.getItem('user_login'));

// 1. KIỂM TRA NGUỒN DỮ LIỆU (Mua ngay hay Giỏ hàng?)
const checkoutType = localStorage.getItem('checkout_type'); // 'buynow' hoặc 'cart'
let cart = [];

if (checkoutType === 'buynow') {
    // Nếu là Mua ngay -> Lấy từ giỏ tạm
    cart = JSON.parse(localStorage.getItem('temp_cart')) || [];
} else {
    // Nếu là bình thường -> Lấy từ giỏ hàng chính
    cart = JSON.parse(localStorage.getItem('my_cart')) || [];
}

// Kiểm tra dữ liệu
if (!user || cart.length === 0) {
    alert("Không có thông tin đơn hàng!");
    window.location.href = 'index.html';
}

// Điền thông tin user cố định
document.getElementById('fullname').value = user.fullname;
document.getElementById('phone').value = user.phone;

// --- 2. XỬ LÝ ĐỊA CHỈ GIAO HÀNG ---
renderAddressOptions();

function renderAddressOptions() {
    const container = document.getElementById('saved-addresses-container');
    const addresses = user.addresses || [];

    if (addresses.length > 0) {
        // SỬA ĐOẠN NÀY: Bỏ style inline, chỉ dùng class "address-option"
        container.innerHTML = addresses.map((addr, index) => `
            <label class="address-option">
                <input type="radio" name="selected_address" value="${addr.detail}" ${index===0 ? 'checked' : ''} onchange="toggleOtherAddress(false)">
                <span>${addr.detail}</span>
            </label>
        `).join('');
        
        toggleOtherAddress(false);
    } else {
        container.innerHTML = '<p style="color:#666; font-size:0.9rem; margin-bottom:10px;">Bạn chưa lưu địa chỉ nào.</p>';
        document.getElementById('radio-other').checked = true;
        toggleOtherAddress(true);
    }
}

// Hàm ẩn/hiện ô nhập tay (Textarea)
function toggleOtherAddress(show) {
    const textarea = document.getElementById('address');
    if (show) {
        textarea.style.display = 'block';
        textarea.focus();
    } else {
        textarea.style.display = 'none';
        textarea.value = ''; // Xóa nếu chọn cái có sẵn
    }
}

// --- 3. TÍNH TOÁN TIỀN ---
let tempTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
let discount = 0;
let finalTotal = tempTotal;

// Render danh sách sản phẩm
const itemsList = document.getElementById('order-items-list');
itemsList.innerHTML = cart.map(item => `
    <div class="order-item">
        <img src="${item.image}" alt="img">
        <div style="flex:1">
            <div style="font-weight:600; font-size:0.9rem;">
                ${item.name} 
                ${item.selectedSize ? `<span style="font-weight:normal; font-size:0.8rem; background:#f3f4f6; padding:2px 5px; border-radius:4px;">(${item.selectedSize})</span>` : ''}
            </div>
            <div style="font-size:0.85rem; color:#666">SL: ${item.quantity} x ${Number(item.price).toLocaleString()} đ</div>
        </div>
        <div style="font-weight:bold;">${(item.price * item.quantity).toLocaleString()} đ</div>
    </div>
`).join('');

updateSummary();

function updateSummary() {
    finalTotal = tempTotal - discount;
    if (finalTotal < 0) finalTotal = 0;

    document.getElementById('temp-total').innerText = tempTotal.toLocaleString('vi-VN') + ' đ';
    document.getElementById('discount-amount').innerText = '-' + discount.toLocaleString('vi-VN') + ' đ';
    document.getElementById('final-total').innerText = finalTotal.toLocaleString('vi-VN') + ' đ';
}

function selectPayment(type) {
    document.querySelectorAll('.payment-option').forEach(el => el.classList.remove('selected'));
    event.currentTarget.classList.add('selected');
}

// --- 4. XỬ LÝ VOUCHER ---
async function applyVoucher() {
    const code = document.getElementById('voucher-code').value.trim().toUpperCase();
    const msg = document.getElementById('voucher-message');

    if (!code) return;

    try {
        const res = await fetch('http://localhost:3000/vouchers');
        const vouchers = await res.json();
        const validVoucher = vouchers.find(v => v.code === code);

        if (validVoucher) {
            if (validVoucher.type === 'percent') {
                discount = tempTotal * (validVoucher.discount / 100);
            } else {
                discount = validVoucher.discount;
            }
            msg.style.color = 'green';
            msg.innerText = `Đã áp dụng mã: Giảm ${validVoucher.discount}${validVoucher.type === 'percent' ? '%' : 'đ'}`;
            updateSummary();
        } else {
            discount = 0;
            msg.style.color = 'red';
            msg.innerText = 'Mã giảm giá không hợp lệ!';
            updateSummary();
        }
    } catch (err) { console.error(err); }
}

// --- 5. GỬI ĐƠN HÀNG ---
async function submitOrder() {
    // Logic lấy địa chỉ cuối cùng
    let finalAddress = '';
    const selectedRadio = document.querySelector('input[name="selected_address"]:checked');
    
    if (!selectedRadio) {
        alert("Vui lòng chọn hoặc nhập địa chỉ!");
        return;
    }

    if (selectedRadio.value === 'other') {
        finalAddress = document.getElementById('address').value.trim();
        if (!finalAddress) {
            alert("Vui lòng nhập địa chỉ cụ thể!");
            document.getElementById('address').focus();
            return;
        }
    } else {
        finalAddress = selectedRadio.value;
    }

    const paymentMethod = document.querySelector('input[name="payment"]:checked').value;

    const order = {
        id: Date.now().toString().slice(-6), // ID ngắn gọn 6 số
        userId: user.id,
        userName: user.fullname,
        userPhone: user.phone,
        items: cart,
        tempPrice: tempTotal,
        discount: discount,
        totalPrice: finalTotal,
        shippingAddress: finalAddress, // Dùng địa chỉ đã xử lý
        paymentMethod: paymentMethod,
        date: new Date().toISOString().split('T')[0],
        status: 'Chờ xử lý'
    };

    if (confirm(`Xác nhận đặt đơn hàng trị giá ${finalTotal.toLocaleString()} đ?`)) {
        await fetch('http://localhost:3000/orders', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(order)
        });

        // CHỈ XÓA GIỎ HÀNG NẾU KHÔNG PHẢI LÀ MUA NGAY
        if (checkoutType !== 'buynow') {
            localStorage.removeItem('my_cart');
        }
        
        // Luôn xóa giỏ tạm và loại thanh toán
        localStorage.removeItem('temp_cart');
        localStorage.removeItem('checkout_type');

        alert("Đặt hàng thành công!");
        window.location.href = 'profile.html';
    }
}