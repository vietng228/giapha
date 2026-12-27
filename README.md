# Gia phả họ Nguyễn

Web tĩnh chạy trên GitHub Pages. Ai có link cũng xem được. Muốn cập nhật thì đăng nhập.

| Nơi lưu | Chế độ | Chứa gì |
| --- | --- | --- |
| repo `giapha`, nhánh `main` | public | Giao diện |
| repo `giapha`, nhánh `data` | public | `data.json` (bản xem chung) và `keys.json` (mã đăng nhập đã mã hóa), app tự ghi |
| repo `giapha-data` | **private** | Dữ liệu gốc và tài khoản |

Bản xem chung **không có** ngày sinh, ghi chú và quan hệ con nuôi của người còn sống. Người đã mất thì hiện đầy đủ.

## Cài lần đầu (chỉ quản trị)

1. Vào **GitHub → Settings → Developer settings → Fine-grained tokens → Generate new token**. Chọn 2 repo `giapha` và `giapha-data`, cấp quyền **Contents: Read and write**.
2. Mở trang, vào **Thành viên → Đăng nhập để cập nhật → Quản trị: nhập mã GitHub**, dán mã.
3. Tạo tài khoản quản trị. Từ sau, trên máy nào cũng chỉ cần tên và mật khẩu.

## Thêm người cập nhật

**Thành viên → Tài khoản → Thêm tài khoản**, rồi nhắn cho họ tên và mật khẩu. Họ vào trang và đăng nhập bình thường, không cần mã hay link riêng.

Tên đăng nhập không phân biệt dấu, chữ hoa, khoảng trắng: "Cụ Ba" và "cuba" là một.

## Cần biết

- `keys.json` nằm ở nơi công khai, chỉ được bảo vệ bằng mật khẩu. Mật khẩu yếu có thể bị dò, khi đó người dò sửa và đọc được dữ liệu của 2 repo này. Nên dùng mật khẩu app gợi ý.
- Khi khóa một người không còn tin tưởng, hoặc lộ mật khẩu: xóa mã GitHub cũ, tạo mã mới, rồi quản trị nhập lại mã ở màn đăng nhập. Người khác vẫn dùng mật khẩu cũ.
- Mã GitHub hết hạn thì làm tương tự.
- Người xem thấy thay đổi sau khoảng 5 phút.
- Thông tin đã lên bản xem chung vẫn còn trong lịch sử nhánh `data` sau khi xóa.
- Mỗi lần lưu là một commit ghi tên tài khoản trong `giapha-data`, có thể xem lại bản cũ.
