// Trang bản đồ — khởi tạo Leaflet + các lớp nền.
(() => {
    'use strict';

    const el = document.getElementById('map');
    if (!el) return;

    if (typeof L === 'undefined') {
        el.innerHTML = '<p class="map-error">Không tải được thư viện bản đồ. Kiểm tra kết nối mạng rồi tải lại trang.</p>';
        return;
    }

    const lat = Number(el.dataset.lat);
    const lng = Number(el.dataset.lng);
    const zoom = Number(el.dataset.zoom);

    const map = L.map(el, { zoomSnap: 1, wheelPxPerZoomLevel: 120 }).setView([lat, lng], zoom);

    // Tuỳ chọn chung cho mọi lớp nền:
    // - updateWhenZooming:false → không tải ô của các mức trung gian khi đang zoom,
    //   chỉ tải mức đích → ít request hơn, ô cần xem về sớm hơn.
    // - keepBuffer:4 → giữ thêm ô quanh khung nhìn, kéo bản đồ không bị trắng.
    const tileOpts = { updateWhenZooming: false, keepBuffer: 4 };

    // Lớp nền: OSM (mặc định) và ảnh vệ tinh Esri; lớp nhãn Esri phủ lên vệ tinh.
    const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        ...tileOpts,
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    });

    const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        ...tileOpts,
        maxZoom: 19,
        attribution: 'Ảnh vệ tinh &copy; Esri, Maxar, Earthstar Geographics'
    });

    const labels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        ...tileOpts,
        maxZoom: 19,
        attribution: 'Nhãn &copy; Esri'
    });

    osm.addTo(map);

    // Báo đang tải khi lớp nền chính còn chờ ô.
    const loading = el.querySelector('.map-loading');
    let loadTimer = 0;
    const watchLoading = (layer) => {
        layer.on('loading', () => {
            clearTimeout(loadTimer);
            loadTimer = setTimeout(() => { if (loading) loading.hidden = false; }, 300);
        });
        layer.on('load', () => {
            clearTimeout(loadTimer);
            if (loading) loading.hidden = true;
        });
        // Ô ảnh lỗi → báo ra thay vì để bản đồ trắng.
        layer.on('tileerror', () => {
            if (!loading) return;
            loading.textContent = 'Không tải được ảnh bản đồ. Thử đổi lớp hoặc kiểm tra mạng.';
            loading.hidden = false;
        });
        layer.on('tileload', () => {
            if (loading) loading.textContent = 'Đang tải bản đồ…';
        });
    };
    watchLoading(osm);
    watchLoading(satellite);

    L.control.layers({
        'Bản đồ': osm,
        'Vệ tinh': satellite
    }, {
        'Tên đường, địa danh': labels
    }, { position: 'topright' }).addTo(map);

    L.control.scale({ imperial: false }).addTo(map);
})();
