// Tính năng trên bản đồ: menu chuột phải, ghim tạm, lưu/xoá địa điểm (AJAX), phong thủy.
(() => {
    'use strict';

    const app = window.MapCheckPT || {};
    const map = app.map;
    if (!map) return;
    const fs = app.fengShui;

    const mapEl = document.getElementById('map');
    const ctxMenu = document.getElementById('map-ctx');
    const fsPanel = document.getElementById('fs-panel');
    const placeForm = document.getElementById('place-form');
    const placeModalEl = document.getElementById('place-modal');
    const toastEl = document.getElementById('map-toast');

    const fmt = (latlng) => `${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)}`;

    // ---------- Thông báo nhỏ ----------
    let toastTimer = 0;
    const toast = (text) => {
        if (!toastEl) return;
        toastEl.textContent = text;
        toastEl.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2500);
    };

    const antiforgeryToken = () =>
        document.querySelector('#map-antiforgery input[name="__RequestVerificationToken"]')?.value ?? '';

    // Dựng phần tử DOM an toàn: dữ liệu người dùng luôn qua textContent.
    const h = (tag, attrs = {}, ...children) => {
        const node = document.createElement(tag);
        for (const [k, v] of Object.entries(attrs)) {
            if (k === 'class') node.className = v;
            else if (k === 'text') node.textContent = v;
            else node.setAttribute(k, v);
        }
        children.filter(Boolean).forEach((c) => node.append(c));
        return node;
    };

    // ---------- Menu chuột phải ----------
    let ctxLatLng = null;

    const hideMenu = () => {
        if (ctxMenu) ctxMenu.hidden = true;
    };

    map.on('contextmenu', (e) => {
        if (!ctxMenu) return;
        ctxLatLng = e.latlng;
        ctxMenu.querySelector('[data-ctx-coords]').textContent = fmt(e.latlng);
        ctxMenu.hidden = false;

        // Đặt cạnh con trỏ, không tràn khỏi màn hình.
        const { clientX, clientY } = e.originalEvent;
        const w = ctxMenu.offsetWidth, hgt = ctxMenu.offsetHeight;
        ctxMenu.style.left = `${Math.min(clientX, window.innerWidth - w - 8)}px`;
        ctxMenu.style.top = `${Math.min(clientY, window.innerHeight - hgt - 8)}px`;
        ctxMenu.querySelector('button')?.focus({ preventScroll: true });
    });
    map.on('movestart zoomstart click', hideMenu);
    window.addEventListener('blur', hideMenu);
    window.addEventListener('resize', hideMenu);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') hideMenu();
    });

    document.addEventListener('click', (e) => {
        const item = e.target.closest('[data-ctx-action]');
        if (!item) {
            if (ctxMenu && !ctxMenu.hidden && !e.target.closest('#map-ctx')) hideMenu();
            return;
        }
        e.preventDefault();
        hideMenu();
        if (!ctxLatLng) return;
        const latlng = ctxLatLng;
        switch (item.dataset.ctxAction) {
            case 'copy': copyCoords(latlng); break;
            case 'zoom': map.flyTo(latlng, Math.min(Math.max(map.getZoom() + 3, 15), map.getMaxZoom())); break;
            case 'pin': addTempPin(latlng); break;
            case 'save': openSaveForm(latlng); break;
            case 'fengshui': openFengShui(latlng); break;
        }
    });

    // ---------- Sao chép toạ độ ----------
    const copyCoords = async (latlng) => {
        const text = fmt(latlng);
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            // Trình duyệt không cho clipboard API → cách cũ.
            const ta = h('textarea', { class: 'visually-hidden' });
            ta.value = text;
            document.body.append(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
        }
        toast(`Đã sao chép: ${text}`);
    };

    // ---------- Popup: Leaflet chặn click lan ra document → uỷ quyền sự kiện ngay trên popup ----------
    const popupActions = {};
    map.on('popupopen', (e) => {
        const el = e.popup.getElement();
        if (!el || el.dataset.bound) return;
        el.dataset.bound = '1';
        el.addEventListener('click', (ev) => {
            const btn = ev.target.closest('[data-popup-action]');
            if (!btn) return;
            ev.preventDefault();
            popupActions[btn.dataset.popupAction]?.(btn, e.popup);
        });
    });

    // ---------- Ghim tạm ----------
    const addTempPin = (latlng) => {
        const marker = L.marker(latlng, { title: 'Ghim tạm' }).addTo(map);
        const content = h('div', { class: 'map-popup' },
            h('div', { class: 'fw-semibold', text: 'Ghim tạm' }),
            h('div', { class: 'text-muted small mb-2', text: fmt(latlng) }),
            h('div', { class: 'd-flex gap-1' },
                h('button', { type: 'button', class: 'btn btn-sm btn-success', 'data-popup-action': 'pin-save', text: 'Lưu địa điểm' }),
                h('button', { type: 'button', class: 'btn btn-sm btn-outline-secondary', 'data-popup-action': 'pin-remove', text: 'Xoá ghim' })));
        content._marker = marker;
        marker.bindPopup(content).openPopup();
    };
    popupActions['pin-remove'] = (_btn, popup) => {
        popup.getContent()._marker?.remove();
    };
    popupActions['pin-save'] = (_btn, popup) => {
        const marker = popup.getContent()._marker;
        if (marker) openSaveForm(marker.getLatLng(), marker);
    };

    // ---------- Địa điểm đã lưu ----------
    const placesLayer = L.layerGroup().addTo(map);
    const placeStyle = { radius: 8, color: '#fff', weight: 2, fillColor: '#1f7a4d', fillOpacity: 0.95 };

    const addPlaceMarker = (p) => {
        const created = new Date(p.createdAt);
        const content = h('div', { class: 'map-popup' },
            h('div', { class: 'fw-semibold', text: p.name }),
            p.note ? h('div', { class: 'map-popup-note', text: p.note }) : null,
            h('div', { class: 'text-muted small', text: fmt(L.latLng(p.lat, p.lng)) }),
            h('div', { class: 'text-muted small mb-2', text: Number.isNaN(created.getTime()) ? '' : `Lưu lúc ${created.toLocaleString('vi-VN')}` }),
            h('button', { type: 'button', class: 'btn btn-sm btn-outline-danger', 'data-popup-action': 'place-delete', 'data-id': String(p.id), text: 'Xoá' }));
        const marker = L.circleMarker([p.lat, p.lng], placeStyle).bindPopup(content).bindTooltip(p.name, { direction: 'top', offset: [0, -6] });
        content._marker = marker;
        placesLayer.addLayer(marker);
        return marker;
    };

    const loadPlaces = async () => {
        const url = mapEl?.dataset.placesUrl;
        if (!url) return;
        try {
            const res = await fetch(url, { headers: { Accept: 'application/json' } });
            const body = await res.json();
            if (!res.ok || !body.ok) throw new Error(body.message || res.statusText);
            body.data.forEach(addPlaceMarker);
        } catch {
            toast('Không tải được danh sách địa điểm đã lưu.');
        }
    };
    loadPlaces();

    // Gửi form POST thật (khi fetch lỗi mạng) — trang sẽ điều hướng lại /Map.
    const realPost = (action, fields) => {
        const form = h('form', { method: 'post', action, class: 'd-none' });
        for (const [name, value] of Object.entries(fields)) {
            const input = h('input', { type: 'hidden', name });
            input.value = value;
            form.append(input);
        }
        document.body.append(form);
        form.submit();
    };

    popupActions['place-delete'] = async (btn, popup) => {
        const id = btn.dataset.id;
        if (!id || !confirm('Xoá địa điểm này?')) return;
        const action = `${mapEl.dataset.deleteUrl}/${encodeURIComponent(id)}`;
        btn.disabled = true;
        let res;
        try {
            res = await fetch(action, {
                method: 'POST',
                headers: { Accept: 'application/json', RequestVerificationToken: antiforgeryToken() }
            });
        } catch {
            realPost(action, { __RequestVerificationToken: antiforgeryToken() });
            return;
        }
        const body = await res.json().catch(() => ({}));
        if (res.ok && body.ok) {
            placesLayer.removeLayer(popup.getContent()._marker);
            toast(body.message || 'Đã xoá.');
        } else {
            btn.disabled = false;
            toast(body.message || 'Xoá không thành công.');
        }
    };

    // ---------- Form lưu địa điểm ----------
    let pendingPin = null;
    const modal = () => window.bootstrap?.Modal.getOrCreateInstance(placeModalEl);

    const openSaveForm = (latlng, pinMarker = null) => {
        if (!placeForm) return;
        pendingPin = pinMarker;
        placeForm.reset();
        placeForm.elements.Lat.value = String(latlng.lat);
        placeForm.elements.Lng.value = String(latlng.lng);
        placeForm.querySelector('[data-place-coords]').textContent = fmt(latlng);
        const err = placeForm.querySelector('[data-place-error]');
        err.hidden = true;
        const m = modal();
        if (!m) { toast('Không mở được form (thiếu Bootstrap).'); return; }
        m.show();
    };
    placeModalEl?.addEventListener('shown.bs.modal', () => placeForm.elements.Name.focus());

    placeForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const err = placeForm.querySelector('[data-place-error]');
        const submitBtn = placeForm.querySelector('[type="submit"]');
        if (!placeForm.elements.Name.value.trim()) {
            err.textContent = 'Nhập tên địa điểm.';
            err.hidden = false;
            return;
        }
        submitBtn.disabled = true;
        let res;
        try {
            res = await fetch(placeForm.action, {
                method: 'POST',
                body: new FormData(placeForm),
                headers: { Accept: 'application/json' }
            });
        } catch {
            placeForm.submit(); // lỗi mạng → submit thật
            return;
        }
        const body = await res.json().catch(() => ({}));
        submitBtn.disabled = false;
        if (!res.ok || !body.ok) {
            err.textContent = body.message || 'Lưu không thành công.';
            err.hidden = false;
            return;
        }
        modal()?.hide();
        pendingPin?.remove();
        pendingPin = null;
        addPlaceMarker(body.data).openTooltip();
        toast(body.message || 'Đã lưu.');
    });

    // ---------- Phong thủy ----------
    let fsLatLng = null;
    let compassMarker = null;
    const facingRange = document.getElementById('fs-facing');
    const facingNum = document.getElementById('fs-facing-num');
    const yearInput = document.getElementById('fs-year');
    const genderInput = document.getElementById('fs-gender');
    const nameInput = document.getElementById('fs-name');

    // Nhớ thông tin gia chủ + hướng nhà trên trình duyệt này (localStorage) → F5 không mất. Không gửi lên server.
    const FS_KEY = 'mapcheckpt.fengshui.owner';
    const saveOwner = () => {
        try {
            localStorage.setItem(FS_KEY, JSON.stringify({
                name: nameInput?.value ?? '', year: yearInput?.value ?? '', gender: genderInput?.value ?? 'male', facing: facingRange?.value ?? '180'
            }));
        } catch { /* hết quota / chế độ riêng tư → bỏ qua */ }
    };
    try {
        const saved = JSON.parse(localStorage.getItem(FS_KEY) || 'null');
        if (saved && typeof saved === 'object') {
            if (nameInput && typeof saved.name === 'string') nameInput.value = saved.name.slice(0, 60);
            if (yearInput && /^\d{0,4}$/.test(String(saved.year ?? ''))) yearInput.value = String(saved.year ?? '');
            if (genderInput && (saved.gender === 'male' || saved.gender === 'female')) genderInput.value = saved.gender;
            const deg = Number(saved.facing);
            if (facingRange && Number.isInteger(deg) && deg >= 0 && deg < 360) {
                facingRange.value = String(deg);
                facingNum.value = String(deg);
            }
        }
    } catch { /* dữ liệu hỏng → dùng mặc định */ }

    const currentYear = () => {
        const year = Number(yearInput?.value);
        return Number.isInteger(year) && year >= 1900 && year <= 2100 ? year : null;
    };

    const renderFengShui = () => {
        if (!fs || !fsLatLng) return;
        const facing = Number(facingRange.value) || 0;
        const year = currentYear();
        const ev = year ? fs.evaluate({ lunarYear: year, gender: genderInput.value, facing }) : null;
        const house = ev ? ev.house : fs.houseOf(facing);

        // La bàn trong suốt trên bản đồ (SVG chỉ chứa dữ liệu tĩnh nội bộ).
        const icon = L.divIcon({ className: 'fs-compass', html: fs.compassSvg({ facing, chart: ev?.chart ?? null }), iconSize: [fs.SIZE, fs.SIZE], iconAnchor: [fs.SIZE / 2, fs.SIZE / 2] });
        if (compassMarker) compassMarker.setLatLng(fsLatLng).setIcon(icon);
        else compassMarker = L.marker(fsLatLng, { icon, interactive: false, keyboard: false, zIndexOffset: -1000 }).addTo(map);

        fsPanel.querySelector('[data-fs-coords]').textContent = fmt(fsLatLng);
        fsPanel.querySelector('[data-fs-facing-info]').replaceChildren(
            h('div', {}, h('strong', { text: `Hướng ${house.facing.dir.name}` }), ` · sơn ${house.facing.mountain.name} (${facing}°)`),
            h('div', { class: 'text-muted', text: `Tọa ${house.sitting.dir.name} · sơn ${house.sitting.mountain.name}` }));

        const result = fsPanel.querySelector('[data-fs-result]');
        if (!ev) {
            result.replaceChildren(h('div', { class: 'text-muted', text: 'Nhập năm sinh để xem phong thủy của gia chủ với vị trí này.' }));
            return;
        }

        const name = nameInput?.value.trim();
        const levelClass = ev.score >= 6 ? 'fs-verdict-good' : ev.score >= 4 ? 'fs-verdict-mid' : 'fs-verdict-bad';
        const dotClass = (good) => good === true ? 'fs-dot fs-good' : good === false ? 'fs-dot fs-bad' : 'fs-dot fs-mid';
        const list = (good) => h('ul', { class: 'fs-list' },
            ...ev.chart.starList.filter((s) => s.good === good).map((s) =>
                h('li', {}, h('span', { class: dotClass(good) }), `${s.name}: ${s.dir.name}`)));

        result.replaceChildren(
            h('div', { class: 'fs-person' },
                h('div', { class: 'fw-semibold', text: name ? `Gia chủ: ${name}` : 'Gia chủ' }),
                h('div', { class: 'text-muted', text: `${ev.info.canChi} (${year}) · ${genderInput.value === 'female' ? 'Nữ' : 'Nam'} · mệnh ${ev.info.napAm} (${ev.info.element})` }),
                h('div', { class: 'text-muted', text: `Cung ${ev.chart.name} · ${ev.chart.group}` })),
            h('div', { class: `fs-verdict ${levelClass}` },
                h('span', { text: `${ev.level}` }), h('span', { class: 'fs-score', text: `${ev.score}/10` })),
            h('ul', { class: 'fs-list fs-reasons' },
                ...ev.reasons.map((r) => h('li', {}, h('span', { class: dotClass(r.good) }), r.text))),
            h('div', { class: 'fw-semibold mt-2', text: 'Gợi ý' }),
            h('ul', { class: 'fs-tips' }, ...ev.tips.map((t) => h('li', { text: t }))),
            ev.star.good ? null : h('button', { type: 'button', class: 'btn btn-sm btn-outline-success mb-2', 'data-fs-action': 'best', 'data-deg': String(ev.best.center), text: `Thử hướng ${ev.best.name} (Sinh khí)` }),
            h('div', { class: 'row g-2' },
                h('div', { class: 'col-6' }, h('div', { class: 'fw-semibold', text: 'Hướng tốt' }), list(true)),
                h('div', { class: 'col-6' }, h('div', { class: 'fw-semibold', text: 'Hướng xấu' }), list(false))));
    };

    const openFengShui = (latlng) => {
        if (!fs || !fsPanel) { toast('Không tải được module phong thủy.'); return; }
        fsLatLng = latlng;
        fsPanel.hidden = false;
        renderFengShui();
        if (map.getZoom() < 16) map.flyTo(latlng, 17);
        else map.panTo(latlng);
    };

    const closeFengShui = () => {
        fsPanel.hidden = true;
        compassMarker?.remove();
        compassMarker = null;
        fsLatLng = null;
    };

    const setFacing = (value) => {
        const v = ((Math.round(Number(value) || 0) % 360) + 360) % 360;
        facingRange.value = String(v);
        facingNum.value = String(v);
        saveOwner();
        renderFengShui();
    };

    document.addEventListener('input', (e) => {
        if (e.target === facingRange || e.target === facingNum) setFacing(e.target.value);
        else if (e.target === yearInput || e.target === nameInput) { saveOwner(); renderFengShui(); }
    });
    document.addEventListener('change', (e) => {
        if (e.target === genderInput) { saveOwner(); renderFengShui(); }
    });
    document.addEventListener('click', (e) => {
        if (e.target.closest('[data-fs-action="close"]')) closeFengShui();
        const best = e.target.closest('[data-fs-action="best"]');
        if (best) setFacing(best.dataset.deg);
    });
})();
