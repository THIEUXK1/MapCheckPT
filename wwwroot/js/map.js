// Trang bản đồ — khởi tạo Leaflet + các lớp nền.
(() => {
    'use strict';

    const el = document.getElementById('map');
    if (!el) return;

    if (typeof L === 'undefined') {
        el.innerHTML = '<p class="map-error">Không tải được thư viện bản đồ. Kiểm tra kết nối mạng rồi tải lại trang.</p>';
        return;
    }

    // Nhớ vị trí + lớp nền lần trước (localStorage) → mở lại hiện ngay vùng cũ, ô đã có sẵn trong cache.
    const VIEW_KEY = 'mapcheckpt.map.view';
    const readSavedView = () => {
        try {
            const v = JSON.parse(localStorage.getItem(VIEW_KEY) || 'null');
            const ok = v && Number.isFinite(v.lat) && Number.isFinite(v.lng) && Number.isFinite(v.zoom)
                && Math.abs(v.lat) <= 85 && Math.abs(v.lng) <= 180 && v.zoom >= 0 && v.zoom <= 20;
            return ok ? v : null;
        } catch { return null; }
    };
    const saved = readSavedView();

    const lat = saved ? saved.lat : Number(el.dataset.lat);
    const lng = saved ? saved.lng : Number(el.dataset.lng);
    const zoom = saved ? saved.zoom : Number(el.dataset.zoom);

    const map = L.map(el, { zoomSnap: 1, wheelPxPerZoomLevel: 120, maxZoom: 20 }).setView([lat, lng], zoom);

    // Tuỳ chọn chung cho mọi lớp nền:
    // - updateWhenZooming:false → không tải ô của các mức trung gian khi đang zoom,
    //   chỉ tải mức đích → ít request hơn, ô cần xem về sớm hơn.
    // - keepBuffer:4 → giữ thêm ô quanh khung nhìn, kéo bản đồ không bị trắng.
    // - maxNativeZoom: mức cao nhất máy chủ có dữ liệu; mức cao hơn (tới 20) phóng to ảnh mức đó.
    //   Esri ở nhiều vùng VN: đường phố chỉ chắc tới 17, vệ tinh tới 18 — sâu hơn trả ô "Map data not yet available".
    // - crossOrigin → tải ô dạng CORS để service worker lưu được ảnh thật (không phải opaque).
    const tileOpts = { updateWhenZooming: false, keepBuffer: 4, maxNativeZoom: 19, maxZoom: 20, crossOrigin: true };

    // Lưu ô đã xem vào Cache Storage (xem tile-cache-sw.js). Lỗi đăng ký thì bỏ qua — bản đồ vẫn chạy bình thường.
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/js/tile-cache-sw.js', { scope: '/' }).catch(() => { });
    }

    // Lớp nền: Stadia chi tiết (mặc định), Esri đường phố, OSM, ảnh vệ tinh Esri; lớp nhãn Esri phủ lên vệ tinh.
    const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        ...tileOpts,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    });

    const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        ...tileOpts,
        maxNativeZoom: 18,
        attribution: 'Ảnh vệ tinh &copy; Esri, Maxar, Earthstar Geographics'
    });

    const labels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        ...tileOpts,
        maxNativeZoom: 18,
        attribution: 'Nhãn &copy; Esri'
    });

    // Bản đồ đường phố Esri — dự phòng (mạng nội bộ hay chặn tile.openstreetmap.org).
    const esriStreet = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        ...tileOpts,
        maxNativeZoom: 17,
        attribution: 'Bản đồ &copy; Esri, HERE, Garmin, OpenStreetMap'
    });

    // Bản đồ chi tiết Stadia (dữ liệu OSM, nét tới mức 20, ảnh @2x trên màn hình độ phân giải cao).
    // localhost dùng không cần khoá; lên production phải đăng ký tài khoản Stadia + khai báo tên miền.
    // (CARTO đã thử: chỉ trả ảnh hình mờ; tile.osm.org bị chặn "Access denied".)
    const stadia = L.tileLayer('https://tiles.stadiamaps.com/tiles/osm_bright/{z}/{x}/{y}{r}.png', {
        ...tileOpts,
        maxNativeZoom: 20,
        attribution: '&copy; <a href="https://stadiamaps.com/">Stadia Maps</a> &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    });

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
    watchLoading(esriStreet);
    watchLoading(stadia);

    const baseLayers = {
        'Bản đồ chi tiết': stadia,
        'Bản đồ (Esri)': esriStreet,
        'Bản đồ (OSM)': osm,
        'Vệ tinh': satellite
    };
    // Gắn lớp nền sau khi đã nghe sự kiện 'loading' để thông báo đang tải hiện cả lần đầu.
    const savedBase = saved && Object.prototype.hasOwnProperty.call(baseLayers, saved.base) ? saved.base : 'Bản đồ chi tiết';
    let currentBase = savedBase;
    baseLayers[savedBase].addTo(map);

    const saveView = () => {
        const c = map.getCenter();
        try {
            localStorage.setItem(VIEW_KEY, JSON.stringify({ lat: c.lat, lng: c.lng, zoom: map.getZoom(), base: currentBase }));
        } catch { /* hết quota / chế độ riêng tư → bỏ qua */ }
    };
    map.on('moveend', saveView);
    map.on('baselayerchange', (e) => { currentBase = e.name; saveView(); });

    L.control.layers(baseLayers, {
        'Tên đường, địa danh': labels
    }, { position: 'topright' }).addTo(map);

    L.control.scale({ imperial: false }).addTo(map);

    // Cho các script tính năng (map-features.js) dùng chung đối tượng bản đồ.
    window.MapCheckPT = Object.assign(window.MapCheckPT || {}, { map });
})();
