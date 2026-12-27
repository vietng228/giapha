# Gia phả họ Nguyễn

Web tĩnh chạy trên GitHub Pages. Repo này chỉ chứa giao diện, **không có thông tin người trong họ**. Dữ liệu và tài khoản nằm trong một repo private riêng.

| Repo | Chế độ | Chứa gì |
| --- | --- | --- |
| `giapha` | public (để dùng Pages miễn phí) | `index.html`, `store.js` |
| `giapha-data` | **private** | `data/gia-pha.json`, app tự tạo |

## Cài lần đầu

1. Tạo repo private `giapha-data`, tick **Add a README** để có sẵn nhánh `main`.
2. Tạo repo public `giapha`, tải các file này lên. Vào **Settings → Pages**, chọn nhánh `main`, thư mục `/ (root)`.
3. Vào **GitHub → Settings → Developer settings → Fine-grained tokens**, tạo 2 mã, cả hai chỉ chọn repo `giapha-data`:
   - Mã quản trị: **Contents: Read and write**
   - Mã người xem: **Contents: Read-only**
4. Mở link Pages, nhập chủ repo, tên repo và mã quản trị, rồi tạo tài khoản quản trị đầu tiên.

## Mời người trong họ

1. **Thành viên → Tài khoản → Thêm tài khoản**, chọn quyền Người xem.
2. Ở phần **Link mời**, dán mã người xem rồi gửi link nhận được cho họ. Mở link xong chỉ cần đăng nhập.

Người nhập cần sửa được dữ liệu thì tạo cho họ một mã riêng có quyền Read and write.

## Cần biết

- Link mời chứa mã truy cập. Ai có link đều có thể đọc file dữ liệu qua GitHub, kể cả khi không có tài khoản trong app. Chỉ gửi riêng cho người trong họ, không đăng công khai.
- Khóa tài khoản chỉ chặn trong app. Muốn chặn hẳn, xóa mã GitHub cũ, tạo mã mới và gửi lại link mời.
- Mã GitHub có hạn dùng. Khi hết hạn, tạo mã mới và gửi lại link.
- Không dán mã GitHub vào code hay tin nhắn công khai.
- Mỗi lần lưu là một commit ghi tên tài khoản, nên xem lại hoặc khôi phục được bản cũ trong repo dữ liệu.
- File dữ liệu tối đa 1 MB, khoảng vài nghìn người.
