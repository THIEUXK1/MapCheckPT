// Phong thủy: 24 sơn, 8 hướng, Bát trạch (cung mệnh theo năm sinh âm lịch + giới tính), vẽ la bàn SVG.
// Chỉ tính toán + dựng SVG; gắn lên bản đồ ở map-features.js.
(() => {
    'use strict';

    // 24 sơn, mỗi sơn 15°, Tý ở giữa hướng Bắc (352.5°–7.5°).
    const MOUNTAINS = ['Tý', 'Quý', 'Sửu', 'Cấn', 'Dần', 'Giáp', 'Mão', 'Ất', 'Thìn', 'Tốn', 'Tỵ', 'Bính',
        'Ngọ', 'Đinh', 'Mùi', 'Khôn', 'Thân', 'Canh', 'Dậu', 'Tân', 'Tuất', 'Càn', 'Hợi', 'Nhâm'];

    // 8 hướng, mỗi hướng 45°, kèm quái tương ứng (Hậu thiên Bát quái).
    const DIRECTIONS = [
        { key: 'N', name: 'Bắc', short: 'B', trigram: 'Khảm' },
        { key: 'NE', name: 'Đông Bắc', short: 'ĐB', trigram: 'Cấn' },
        { key: 'E', name: 'Đông', short: 'Đ', trigram: 'Chấn' },
        { key: 'SE', name: 'Đông Nam', short: 'ĐN', trigram: 'Tốn' },
        { key: 'S', name: 'Nam', short: 'N', trigram: 'Ly' },
        { key: 'SW', name: 'Tây Nam', short: 'TN', trigram: 'Khôn' },
        { key: 'W', name: 'Tây', short: 'T', trigram: 'Đoài' },
        { key: 'NW', name: 'Tây Bắc', short: 'TB', trigram: 'Càn' }
    ];
    const DIR_BY_KEY = Object.fromEntries(DIRECTIONS.map((d, i) => [d.key, { ...d, center: i * 45 }]));
    const EAST_GROUP = new Set(['N', 'E', 'SE', 'S']); // Khảm, Chấn, Tốn, Ly

    const STARS = [
        { key: 'sinhKhi', name: 'Sinh khí', good: true, rank: 1 },
        { key: 'thienY', name: 'Thiên y', good: true, rank: 2 },
        { key: 'dienNien', name: 'Diên niên', good: true, rank: 3 },
        { key: 'phucVi', name: 'Phục vị', good: true, rank: 4 },
        { key: 'tuyetMenh', name: 'Tuyệt mệnh', good: false, rank: 1 },
        { key: 'nguQuy', name: 'Ngũ quỷ', good: false, rank: 2 },
        { key: 'lucSat', name: 'Lục sát', good: false, rank: 3 },
        { key: 'hoaHai', name: 'Họa hại', good: false, rank: 4 }
    ];

    // Bảng Bát trạch: hướng của từng sao theo cung mệnh (thứ tự như STARS).
    const BA_TRACH = {
        1: ['SE', 'E', 'S', 'N', 'SW', 'NE', 'NW', 'W'],
        2: ['NE', 'W', 'NW', 'SW', 'N', 'SE', 'S', 'E'],
        3: ['S', 'N', 'SE', 'E', 'W', 'NW', 'NE', 'SW'],
        4: ['N', 'S', 'E', 'SE', 'NE', 'SW', 'W', 'NW'],
        6: ['W', 'NE', 'SW', 'NW', 'S', 'E', 'N', 'SE'],
        7: ['NW', 'SW', 'NE', 'W', 'E', 'S', 'SE', 'N'],
        8: ['SW', 'NW', 'W', 'NE', 'SE', 'N', 'E', 'S'],
        9: ['E', 'SE', 'N', 'S', 'NW', 'W', 'SW', 'NE']
    };
    const KUA_NAME = { 1: 'Khảm', 2: 'Khôn', 3: 'Chấn', 4: 'Tốn', 6: 'Càn', 7: 'Đoài', 8: 'Cấn', 9: 'Ly' };

    const norm = (deg) => ((deg % 360) + 360) % 360;

    const mountainOf = (deg) => {
        const i = Math.floor(norm(deg + 7.5) / 15) % 24;
        return { index: i, name: MOUNTAINS[i], from: norm(i * 15 - 7.5), to: norm(i * 15 + 7.5) };
    };

    const directionOf = (deg) => DIRECTIONS[Math.floor(norm(deg + 22.5) / 45) % 8].key;

    /** Cung mệnh (quái số) theo năm âm lịch. Cung 5: nam → Khôn (2), nữ → Cấn (8). */
    const kuaOf = (lunarYear, gender) => {
        const r = lunarYear % 9;
        let k = gender === 'female' ? (r + 4) % 9 : (11 - r) % 9;
        if (k === 0) k = 9;
        if (k === 5) k = gender === 'female' ? 8 : 2;
        return k;
    };

    /** Trả { kua, name, group, stars: {dirKey: star} } */
    const baTrach = (lunarYear, gender) => {
        const kua = kuaOf(lunarYear, gender);
        const stars = {};
        BA_TRACH[kua].forEach((dirKey, i) => { stars[dirKey] = STARS[i]; });
        return {
            kua,
            name: KUA_NAME[kua],
            group: EAST_GROUP.has(BA_TRACH[kua][3]) ? 'Đông tứ mệnh' : 'Tây tứ mệnh',
            stars,
            starList: STARS.map((s, i) => ({ ...s, dir: DIR_BY_KEY[BA_TRACH[kua][i]] }))
        };
    };

    /** Nhà hướng `facing` → tọa ngược lại; trạch quái theo hướng tọa. */
    const houseOf = (facing) => {
        const sitting = norm(facing + 180);
        const sitKey = directionOf(sitting);
        return {
            facing: { deg: norm(facing), dir: DIR_BY_KEY[directionOf(facing)], mountain: mountainOf(facing) },
            sitting: { deg: sitting, dir: DIR_BY_KEY[sitKey], mountain: mountainOf(sitting) },
            trigram: DIR_BY_KEY[sitKey].trigram,
            group: EAST_GROUP.has(sitKey) ? 'Đông tứ trạch' : 'Tây tứ trạch'
        };
    };

    // ---------- Can chi + nạp âm ngũ hành theo năm âm lịch ----------
    const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
    const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
    // 30 nạp âm theo vòng 60 Giáp Tý, mỗi cặp năm liền nhau chung một nạp âm.
    const NAP_AM = [
        ['Hải Trung Kim', 'Kim'], ['Lư Trung Hỏa', 'Hỏa'], ['Đại Lâm Mộc', 'Mộc'], ['Lộ Bàng Thổ', 'Thổ'], ['Kiếm Phong Kim', 'Kim'],
        ['Sơn Đầu Hỏa', 'Hỏa'], ['Giản Hạ Thủy', 'Thủy'], ['Thành Đầu Thổ', 'Thổ'], ['Bạch Lạp Kim', 'Kim'], ['Dương Liễu Mộc', 'Mộc'],
        ['Tuyền Trung Thủy', 'Thủy'], ['Ốc Thượng Thổ', 'Thổ'], ['Tích Lịch Hỏa', 'Hỏa'], ['Tùng Bách Mộc', 'Mộc'], ['Trường Lưu Thủy', 'Thủy'],
        ['Sa Trung Kim', 'Kim'], ['Sơn Hạ Hỏa', 'Hỏa'], ['Bình Địa Mộc', 'Mộc'], ['Bích Thượng Thổ', 'Thổ'], ['Kim Bạch Kim', 'Kim'],
        ['Phú Đăng Hỏa', 'Hỏa'], ['Thiên Hà Thủy', 'Thủy'], ['Đại Trạch Thổ', 'Thổ'], ['Thoa Xuyến Kim', 'Kim'], ['Tang Đố Mộc', 'Mộc'],
        ['Đại Khê Thủy', 'Thủy'], ['Sa Trung Thổ', 'Thổ'], ['Thiên Thượng Hỏa', 'Hỏa'], ['Thạch Lựu Mộc', 'Mộc'], ['Đại Hải Thủy', 'Thủy']
    ];
    const yearInfo = (lunarYear) => {
        const i = ((lunarYear - 4) % 60 + 60) % 60;
        const [napAm, element] = NAP_AM[Math.floor(i / 2)];
        return { canChi: `${CAN[i % 10]} ${CHI[i % 12]}`, napAm, element };
    };

    // Ngũ hành của 8 hướng (theo quái).
    const DIR_ELEMENT = { N: 'Thủy', NE: 'Thổ', E: 'Mộc', SE: 'Mộc', S: 'Hỏa', SW: 'Thổ', W: 'Kim', NW: 'Kim' };
    const GENERATES = { 'Mộc': 'Hỏa', 'Hỏa': 'Thổ', 'Thổ': 'Kim', 'Kim': 'Thủy', 'Thủy': 'Mộc' };
    const CONTROLS = { 'Mộc': 'Thổ', 'Thổ': 'Thủy', 'Thủy': 'Hỏa', 'Hỏa': 'Kim', 'Kim': 'Mộc' };

    /** Quan hệ ngũ hành giữa hướng nhà (dir) và mệnh người (person), điểm -2..+2. */
    const elementRelation = (dir, person) => {
        if (dir === person) return { score: 1, text: `Hướng hành ${dir} tương hòa với mệnh ${person}` };
        if (GENERATES[dir] === person) return { score: 2, text: `Hướng hành ${dir} sinh mệnh ${person} (được nâng đỡ)` };
        if (GENERATES[person] === dir) return { score: 0, text: `Mệnh ${person} sinh hướng hành ${dir} (hao tổn nhẹ)` };
        if (CONTROLS[person] === dir) return { score: 0, text: `Mệnh ${person} khắc hướng hành ${dir} (chế ngự được)` };
        return { score: -2, text: `Hướng hành ${dir} khắc mệnh ${person} (bất lợi)` };
    };

    const STAR_SCORE = { sinhKhi: 4, thienY: 3, dienNien: 3, phucVi: 2, hoaHai: -1, lucSat: -2, nguQuy: -3, tuyetMenh: -4 };
    const STAR_MEANING = {
        sinhKhi: 'vượng tài lộc, công danh',
        thienY: 'tốt sức khoẻ, có quý nhân',
        dienNien: 'hoà thuận gia đạo, bền lâu',
        phucVi: 'bình yên, vững vàng',
        hoaHai: 'thị phi, trắc trở nhỏ',
        lucSat: 'bất hoà, kiện tụng',
        nguQuy: 'hao tài, tai hoạ',
        tuyetMenh: 'rất xấu: bệnh tật, tổn thất'
    };

    /**
     * Đánh giá phong thủy của một người với ngôi nhà hướng `facing` tại vị trí đang xem.
     * Điểm thô = sao Bát trạch của hướng nhà (-4..4) + ngũ hành hướng/mệnh (-2..2) → quy về thang 10.
     * Không cộng "nhóm trạch theo tọa": hướng tốt của Đông tứ mệnh luôn có tọa thuộc Tây tứ trạch (và ngược lại),
     * nên tiêu chí đó luôn mâu thuẫn với sao của hướng nhà.
     */
    const evaluate = ({ lunarYear, gender, facing }) => {
        const chart = baTrach(lunarYear, gender);
        const info = yearInfo(lunarYear);
        const house = houseOf(facing);
        const star = chart.stars[house.facing.dir.key];
        const dirElement = DIR_ELEMENT[house.facing.dir.key];
        const rel = elementRelation(dirElement, info.element);

        const raw = STAR_SCORE[star.key] + rel.score;
        const score = Math.round(((raw + 6) / 12) * 10);
        const level = score >= 8 ? 'Rất tốt' : score >= 6 ? 'Tốt' : score >= 4 ? 'Trung bình' : 'Xấu';

        const reasons = [
            { good: star.good, text: `Hướng ${house.facing.dir.name} là ${star.name} của cung ${chart.name}: ${STAR_MEANING[star.key]}.` },
            { good: rel.score > 0 ? true : rel.score < 0 ? false : null, text: `${rel.text}.` }
        ];

        const best = chart.starList[0].dir;
        const tips = [];
        if (!star.good) {
            tips.push(`Nên mở cửa chính về hướng ${best.name} (Sinh khí, khoảng ${best.center}°) thay vì ${house.facing.dir.name}.`);
        }
        tips.push(`Giường ngủ / bàn làm việc quay về ${chart.starList[1].dir.name} (Thiên y) hoặc ${chart.starList[2].dir.name} (Diên niên).`);
        tips.push(`Bếp đặt ở phía xấu (${chart.starList[4].dir.name} – Tuyệt mệnh), miệng bếp quay về hướng tốt.`);

        return { chart, info, house, star, score, level, reasons, tips, best };
    };

    // ---------- SVG la bàn ----------
    const SIZE = 320;
    const C = SIZE / 2;
    const R_OUT = 152, R_MID = 124, R_IN = 84;
    const pt = (r, deg) => {
        const a = deg * Math.PI / 180;
        return [C + r * Math.sin(a), C - r * Math.cos(a)];
    };
    const f = (n) => n.toFixed(2);
    const sector = (r1, r2, a1, a2) => {
        const [x1, y1] = pt(r2, a1), [x2, y2] = pt(r2, a2), [x3, y3] = pt(r1, a2), [x4, y4] = pt(r1, a1);
        const large = norm(a2 - a1) > 180 ? 1 : 0;
        return `M${f(x1)},${f(y1)} A${r2},${r2} 0 ${large} 1 ${f(x2)},${f(y2)} L${f(x3)},${f(y3)} A${r1},${r1} 0 ${large} 0 ${f(x4)},${f(y4)} Z`;
    };

    /**
     * @param {{facing:number, chart?: ReturnType<typeof baTrach>|null}} opts
     * @returns {string} chuỗi SVG (chỉ dữ liệu tĩnh nội bộ, không có dữ liệu người dùng)
     */
    const compassSvg = ({ facing, chart }) => {
        const parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true">`];
        parts.push(`<circle cx="${C}" cy="${C}" r="${R_OUT}" class="fs-ring-out"/>`);

        // Vòng 8 hướng (tô màu tốt/xấu nếu có cung mệnh).
        DIRECTIONS.forEach((d, i) => {
            const center = i * 45;
            const star = chart ? chart.stars[d.key] : null;
            const cls = star ? (star.good ? 'fs-good' : 'fs-bad') : 'fs-neutral';
            parts.push(`<path d="${sector(R_IN, R_MID, center - 22.5, center + 22.5)}" class="fs-sector ${cls}"/>`);
            const [tx, ty] = pt((R_IN + R_MID) / 2, center);
            const label = star ? `${d.short}·${star.name}` : `${d.name}`;
            parts.push(`<text x="${f(tx)}" y="${f(ty)}" class="fs-dir-label" transform="rotate(${center} ${f(tx)} ${f(ty)})">${label}</text>`);
        });

        // Vòng 24 sơn.
        MOUNTAINS.forEach((m, i) => {
            const center = i * 15;
            const [lx1, ly1] = pt(R_MID, center - 7.5), [lx2, ly2] = pt(R_OUT, center - 7.5);
            parts.push(`<line x1="${f(lx1)}" y1="${f(ly1)}" x2="${f(lx2)}" y2="${f(ly2)}" class="fs-tick"/>`);
            const [tx, ty] = pt((R_MID + R_OUT) / 2, center);
            parts.push(`<text x="${f(tx)}" y="${f(ty)}" class="fs-mtn-label${i % 6 === 0 ? ' fs-cardinal' : ''}" transform="rotate(${center} ${f(tx)} ${f(ty)})">${m}</text>`);
        });
        parts.push(`<circle cx="${C}" cy="${C}" r="${R_MID}" class="fs-ring"/><circle cx="${C}" cy="${C}" r="${R_IN}" class="fs-ring"/>`);

        // Chữ thập + kim hướng nhà (đỏ) và hướng tọa (xám).
        const [nx, ny] = pt(R_IN, 0), [sx, sy] = pt(R_IN, 180), [ex, ey] = pt(R_IN, 90), [wx, wy] = pt(R_IN, 270);
        parts.push(`<line x1="${f(nx)}" y1="${f(ny)}" x2="${f(sx)}" y2="${f(sy)}" class="fs-cross"/><line x1="${f(ex)}" y1="${f(ey)}" x2="${f(wx)}" y2="${f(wy)}" class="fs-cross"/>`);
        const [hx, hy] = pt(R_OUT - 4, facing), [bx, by] = pt(R_IN - 10, facing + 180);
        const [a1x, a1y] = pt(R_OUT - 22, facing - 4), [a2x, a2y] = pt(R_OUT - 22, facing + 4);
        parts.push(`<line x1="${C}" y1="${C}" x2="${f(bx)}" y2="${f(by)}" class="fs-needle-back"/>`);
        parts.push(`<line x1="${C}" y1="${C}" x2="${f(hx)}" y2="${f(hy)}" class="fs-needle"/>`);
        parts.push(`<polygon points="${f(hx)},${f(hy)} ${f(a1x)},${f(a1y)} ${f(a2x)},${f(a2y)}" class="fs-needle-head"/>`);
        parts.push(`<circle cx="${C}" cy="${C}" r="4" class="fs-center"/>`);
        parts.push('</svg>');
        return parts.join('');
    };

    window.MapCheckPT = Object.assign(window.MapCheckPT || {}, {
        fengShui: { mountainOf, directionOf, kuaOf, baTrach, houseOf, yearInfo, evaluate, compassSvg, DIR_BY_KEY, SIZE }
    });
})();
