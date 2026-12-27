# Gia phả họ Nguyễn

Web tĩnh chạy trên GitHub Pages. Ai có link cũng xem được. Muốn cập nhật thì đăng nhập.

| Nơi lưu | Chế độ | Chứa gì |
| --- | --- | --- |
| repo `giapha`, nhánh `main` | public | Giao diện |
| repo `giapha`, nhánh `data` | public | `data.json`, bản xem chung, app tự ghi |
| repo `giapha-data` | **private** | Dữ liệu gốc và tài khoản |

Bản xem chung **không có** ngày sinh, ghi chú và quan hệ con nuôi của người còn sống. Người đã mất thì hiện đầy đủ.

## Cài lần đầu

1. Vào **GitHub → Settings → Developer settings → Fine-grained tokens → Generate new token**. Chọn 2 repo `giapha` và `giapha-data`, cấp quyền **Contents: Read and write**.
2. Mở trang, vào **Thành viên → Đăng nhập để cập nhật**, dán mã rồi bấm **Kết nối**.
3. Tạo tài khoản quản trị đầu tiên.

## Thêm người cập nhật

**Thành viên → Tài khoản**: thêm tên và mật khẩu, bấm **Chép link mời** rồi gửi riêng cho người đó.

Tên đăng nhập không phân biệt dấu, chữ hoa, khoảng trắng: "Cụ Ba" và "cuba" là một.

## Cần biết

- Link mời chứa mã có quyền sửa dữ liệu. Không đăng công khai, không dán mã vào code.
- Khóa tài khoản chỉ chặn trong app. Muốn chặn hẳn thì xóa mã GitHub cũ, tạo mã mới và gửi lại link.
- Người xem thấy thay đổi sau khoảng 5 phút.
- Thông tin đã lên bản xem chung vẫn còn trong lịch sử nhánh `data` sau khi xóa.
- Mỗi lần lưu là một commit ghi tên tài khoản trong `giapha-data`, có thể xem lại bản cũ.
