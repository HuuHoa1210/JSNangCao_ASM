// Lấy thông tin user hiện tại ngay đầu file để dùng chung
const currentUser = JSON.parse(localStorage.getItem('user_login'));

class Product {
    constructor(id, name, price, image, description, category, isFeatured, date) {
        this.id = id;
        this.name = name;
        this.price = price;
        this.image = image;
        this.description = description;
        this.category = category;
        this.isFeatured = isFeatured;
        this.date = date;
    }

    isNewByDate(days = 14) {
        if (!this.date) return false;
        const now = new Date();
        const created = new Date(this.date);
        const diff = (now - created) / (1000 * 60 * 60 * 24);
        return diff <= days;
    }

    render() {
        const formattedPrice = Number(this.price).toLocaleString('vi-VN');
        let badgesHtml = '';
        if (this.isFeatured) badgesHtml += `<span class="badge badge-featured">Hot</span>`;
        if (this.isNewByDate()) badgesHtml += `<span class="badge badge-new">Mới</span>`;

        let actionBtnHtml = '';
        if (currentUser && currentUser.role === 'admin') {
            actionBtnHtml = `<span style="color:#aaa; font-size:0.9rem;">(Admin View Only)</span>`;
        } else {
            actionBtnHtml = `
                <div style="display: flex; gap: 10px; margin-top: 10px;">
                    <button class="btn btn-add-cart" onclick="addToCart('${this.id}')" style="flex: 1; margin-top:0;">
                        <i class="fas fa-cart-plus"></i> Thêm
                    </button>
                    <a href="product_detail.html?id=${this.id}" class="btn" style="flex: 1; background: #3b82f6; color: white; text-align:center; text-decoration:none; font-size: 0.9rem;">Chi tiết</a>
                </div>
            `;
        }

        return `
            <div class="product-card" data-id="${this.id}">
                <div class="product-badges">${badgesHtml}</div>
                <a href="product_detail.html?id=${this.id}"><img src="${this.image || 'https://placehold.co/300x200'}" alt="${this.name}"></a>
                <div class="product-info">
                    <a href="product_detail.html?id=${this.id}" style="text-decoration:none; color:inherit;"><h3 class="product-name">${this.name}</h3></a>
                    <p class="product-price">${formattedPrice} đ</p>
                    <p class="product-desc" style="display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${this.description || ''}</p>
                    <div class="product-meta"><span class="product-category">${this.category || 'Khác'}</span></div>
                    ${actionBtnHtml}
                </div>
            </div>
        `;
    }
}

// --- CÁC BIẾN DOM ---
const featuredList = document.getElementById('featured-list');
const newList = document.getElementById('new-list');
const group1List = document.getElementById('group1-list');
const group2List = document.getElementById('group2-list');
const searchInput = document.getElementById('search-input');
const searchResultsContainer = document.getElementById('search-results');
const searchSection = document.getElementById('search-section');
const bannerSlider = document.querySelector('.banner-slider');
const normalSections = document.querySelectorAll('.product-section');
const searchKeywordLabel = document.getElementById('search-keyword');
const searchCountLabel = document.getElementById('search-count');
let productsData = [];

function updateCartBadge() {
    const badge = document.getElementById('cart-badge');
    if (!badge) return;

    const cart = JSON.parse(localStorage.getItem('my_cart')) || [];
    const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);

    if (totalQty > 0) {
        badge.style.display = 'inline-block';
        badge.innerText = totalQty;
    } else {
        badge.style.display = 'none';
    }
}


// --- HÀM RENDER ---
function renderList(container, list) {
    if (!container) return;
    if (!list || list.length === 0) {
        container.innerHTML = '<p>Không có sản phẩm phù hợp.</p>';
        return;
    }
    let html = list.map(item => new Product(
        item.id, item.name, item.price, item.image, item.description, item.category, item.isFeatured, item.date
    ).render()).join('');
    container.innerHTML = html;
}

// --- HÀM ADD TO CART (Bảo vệ 2 lớp) ---
function addToCart(id) {
    if (!currentUser) { alert("Vui lòng đăng nhập!"); window.location.href = 'login.html'; return; }
    if (currentUser.role === 'admin') { alert("Admin không thể mua hàng!"); return; }

    const product = productsData.find(p => p.id == id);
    if (!product) return;

    let cart = JSON.parse(localStorage.getItem('my_cart')) || [];
    const existingItem = cart.find(item => item.id == id);
    if (existingItem) existingItem.quantity += 1;
    else cart.push({ ...product, quantity: 1 });

    localStorage.setItem('my_cart', JSON.stringify(cart));
    alert(`Đã thêm "${product.name}" vào giỏ!`);
    
    // Cập nhật số lượng ngay lập tức
    updateCartBadge();
}

// --- XỬ LÝ HEADER NAV (Quan trọng) ---
const nav = document.querySelector('.main-nav');
if (nav) {
    const baseNav = `
        <a href="#featured">Nổi bật</a>
        <a href="#new">Hàng mới về</a>
        <a href="#cate1">Đồ điện tử</a>
        <a href="#cate2">Quần áo</a>
    `;
    let authNav = '';
    if (currentUser) {
        if (currentUser.role === 'admin') {
            authNav = `<a href="admin.html" style="color: yellow; font-weight: bold;">Đến trang quản trị</a><a href="#" onclick="logout()">Logout</a>`;
        } else {
            // THÊM SPAN CART-BADGE VÀO ĐÂY
            authNav = `
                <a href="cart.html" style="position: relative;">
                    Giỏ hàng <span id="cart-badge" class="cart-badge" style="display:none">0</span>
                </a>
                <a href="profile.html">Chào, ${currentUser.fullname}</a>
            `;
        }
    } else {
        authNav = `<a href="login.html">Đăng nhập</a>`;
    }
    nav.innerHTML = baseNav + authNav;
    
    // Gọi hàm update ngay khi load trang
    updateCartBadge();
}

// Hàm đăng xuất nhanh (để Admin thoát ra test user thường)
window.logout = function() {
    localStorage.removeItem('user_login');
    window.location.reload();
}





// 1. Hàm xóa dấu Tiếng Việt (Để tìm kiếm thông minh)
function removeVietnameseTones(str) {
    str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g,"a"); 
    str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g,"e"); 
    str = str.replace(/ì|í|ị|ỉ|ĩ/g,"i"); 
    str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g,"o"); 
    str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g,"u"); 
    str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g,"y"); 
    str = str.replace(/đ/g,"d");
    str = str.replace(/À|Á|Ạ|Ả|Ã|Â|Ầ|Ấ|Ậ|Ẩ|Ẫ|Ă|Ằ|Ắ|Ặ|Ẳ|Ẵ/g, "A");
    str = str.replace(/È|É|Ẹ|Ẻ|Ẽ|Ê|Ề|Ế|Ệ|Ể|Ễ/g, "E");
    str = str.replace(/Ì|Í|Ị|Ỉ|Ĩ/g, "I");
    str = str.replace(/Ò|Ó|Ọ|Ỏ|Õ|Ô|Ồ|Ố|Ộ|Ổ|Ỗ|Ơ|Ờ|Ớ|Ợ|Ở|Ỡ/g, "O");
    str = str.replace(/Ù|Ú|Ụ|Ủ|Ũ|Ư|Ừ|Ứ|Ự|Ử|Ữ/g, "U");
    str = str.replace(/Ỳ|Ý|Ỵ|Ỷ|Ỹ/g, "Y");
    str = str.replace(/Đ/g, "D");
    // Một số ký tự đặc biệt
    str = str.replace(/\u0300|\u0301|\u0303|\u0309|\u0323/g, ""); 
    return str;
}

// 2. Lắng nghe sự kiện nhập liệu
if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        const keyword = e.target.value.trim();
        
        // TRƯỜNG HỢP 1: Ô tìm kiếm trống -> Hiện lại trang chủ
        if (!keyword) {
            searchSection.style.display = 'none';
            if(bannerSlider) bannerSlider.style.display = 'block';
            normalSections.forEach(sec => sec.style.display = 'block');
            return;
        }

        // TRƯỜNG HỢP 2: Có từ khóa -> Ẩn trang chủ, Hiện kết quả
        if(bannerSlider) bannerSlider.style.display = 'none';
        normalSections.forEach(sec => sec.style.display = 'none');
        
        searchSection.style.display = 'block';
        searchKeywordLabel.innerText = `"${keyword}"`;

        // Xử lý logic tìm kiếm (So sánh tên, mô tả, danh mục)
        const keywordClean = removeVietnameseTones(keyword.toLowerCase());

        const filteredProducts = productsData.filter(p => {
            const nameClean = removeVietnameseTones(p.name.toLowerCase());
            const descClean = removeVietnameseTones((p.description || '').toLowerCase());
            const catClean = removeVietnameseTones((p.category || '').toLowerCase());

            return nameClean.includes(keywordClean) || 
                   descClean.includes(keywordClean) || 
                   catClean.includes(keywordClean);
        });

        // Cập nhật số lượng tìm thấy
        searchCountLabel.innerText = `Tìm thấy ${filteredProducts.length} sản phẩm phù hợp.`;

        // Render kết quả ra màn hình
        if (filteredProducts.length > 0) {
            // Dùng lại class Product đã có để render cho đẹp
            const html = filteredProducts.map(item => {
                const product = new Product(
                    item.id, item.name, item.price, item.image,
                    item.description, item.category, item.isFeatured, item.date
                );
                return product.render();
            }).join('');
            searchResultsContainer.innerHTML = html;
        } else {
            searchResultsContainer.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 50px 20px; color: #666;">
                    <p style="font-size: 1.2rem; margin-bottom: 10px;">😕 Không tìm thấy sản phẩm nào.</p>
                    <p>Hãy thử tìm với từ khóa khác (Ví dụ: áo thun, chuột, tai nghe...)</p>
                </div>
            `;
        }
    });
}

// SLIDER BANNER (Giữ nguyên code cũ của bạn)
const slides = document.querySelectorAll('.banner-slide');
const dots = document.querySelectorAll('.banner-dot');
let currentSlide = 0;
let slideTimer = null;

function goToSlide(index) {
    if (!slides.length) return;
    currentSlide = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle('active', i === currentSlide));
    dots.forEach((dot, i) => dot.classList.toggle('active', i === currentSlide));
}
function nextSlide() { goToSlide(currentSlide + 1); }
function startSlideAuto() { stopSlideAuto(); slideTimer = setInterval(nextSlide, 5000); }
function stopSlideAuto() { if (slideTimer) clearInterval(slideTimer); }
dots.forEach(dot => {
    dot.addEventListener('click', () => {
        const index = Number(dot.dataset.index || 0);
        goToSlide(index);
        startSlideAuto();
    });
});
startSlideAuto();

// FETCH DATA
fetch('http://localhost:3000/products')
    .then(res => res.json())
    .then(data => {
        productsData = data;
        renderList(featuredList, productsData.filter(p => p.isFeatured));
        renderList(newList, [...productsData].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,8));
        renderList(group1List, productsData.filter(p => p.category === 'Đồ điện tử'));
        renderList(group2List, productsData.filter(p => p.category === 'Quần áo'));
    });