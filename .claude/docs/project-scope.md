# Project scope — MapCheckPT

## Định nghĩa
- Web hiển thị bản đồ và kiểm tra/check-in các điểm. _(chi tiết nghiệp vụ: người dùng bổ sung)_

## In scope
- Hiển thị điểm trên bản đồ, xem chi tiết điểm.
- Ghi nhận check-in/kiểm tra tại điểm (lưu SQLite).
- Danh sách/lọc điểm và lịch sử kiểm tra.

## Out of scope (đến khi có quyết định)
- App mobile native, chế độ offline.
- Định tuyến/chỉ đường.
- Đa tenant, tích hợp hệ thống ngoài.

## Do
- Mọi thao tác trên bản đồ không reload trang.
- Lưu toạ độ + thời gian UTC cho mỗi lần kiểm tra.

## Don't
- Không lưu vị trí người dùng khi họ chưa thao tác check-in.
- Không phơi API key backend ra client.

## Vùng xám — phải hỏi
- Xác thực/phân quyền (ai được check-in, ai được sửa điểm).
- Có kiểm tra khoảng cách GPS khi check-in không, bán kính bao nhiêu.
- Nhà cung cấp bản đồ (OSM miễn phí hay dịch vụ có key).
- Ảnh/đính kèm khi check-in.
