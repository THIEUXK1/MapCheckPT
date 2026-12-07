# Coding standards

## C#
- File-scoped namespace `MapCheckPT.<Thư mục>`; một kiểu public mỗi file.
- Naming: PascalCase kiểu/method/property · `_camelCase` field private · `camelCase` biến/tham số · `I` tiền tố interface · `Async` hậu tố method async.
- Nullable bật: xử lý null tường minh; `!` chỉ khi chứng minh được.
- DI qua constructor (primary constructor được); không `new` Service/Repository.
- Controller mỏng: nhận request → validate ModelState → gọi Service → trả View/Partial/Json.
- Async đến tận DB; không `.Result`/`.Wait()`.

## Repository
- SQL tham số hoá (`@param`); không nối chuỗi, kể cả ORDER BY — dùng whitelist cột.
- Chỉ SELECT cột cần; tránh N+1 (gom bằng JOIN/IN).
- `using`/`await using` cho connection/command; mở connection ngắn, không giữ static.

## Lỗi & dữ liệu rỗng
- Không nuốt lỗi: `catch` phải log (`ILogger<T>`) và trả kết quả có nghĩa.
- Không tìm thấy → `NotFound()`; dữ liệu sai → `BadRequest`/ModelState lỗi.
- Danh sách rỗng → trả list rỗng, View hiển thị trạng thái "không có dữ liệu".
- AJAX trả JSON thống nhất: `{ ok: bool, message?: string, data?: any }`.

## Frontend
- JS thuần (ES2020+), không thêm jQuery; theo `wwwroot/js/site.js` hoặc file theo trang.
- Event delegation: `document.addEventListener('click', e => { const el = e.target.closest('[data-action]'); ... })`.
- fetch POST kèm header `RequestVerificationToken` lấy từ `@Html.AntiForgeryToken()`.
- Cập nhật DOM cục bộ bằng partial HTML hoặc JSON; không `location.reload()`.
- Dữ liệu người dùng chèn DOM bằng `textContent`, không `innerHTML` với dữ liệu thô.
- Bootstrap 5 utility trước, CSS riêng sau.

## Razor
- `@model` kiểu mạnh; không `ViewBag` cho dữ liệu chính.
- Tag helpers (`asp-action`, `asp-for`) thay vì URL cứng.

## Comment
- Chỉ giải thích "tại sao", không lặp lại code. Thống nhất một ngôn ngữ trong file.
