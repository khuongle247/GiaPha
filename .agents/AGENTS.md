# AI Coding Agent Safety Rules (Workspace Rules)

Bộ quy tắc này được thiết lập để đảm bảo an toàn dữ liệu và hệ thống khi các AI Coding Agent tương tác với dự án Gia Phả.

## 🛡️ Nguyên Tắc Vàng (The Golden Rule)

**Không bao giờ hy sinh dữ liệu để sửa lỗi.**
Nếu phải lựa chọn giữa:
1. Không sửa được lỗi.
2. Có nguy cơ mất dữ liệu hoặc thay đổi không thể khôi phục.

Thì luôn chọn **không sửa** và yêu cầu người dùng xác nhận hoặc cung cấp hướng dẫn bổ sung. An toàn dữ liệu luôn được ưu tiên hơn tốc độ hoặc mức độ tự động hóa.

---

## 📋 Các Quy Tắc Bắt Buộc

1. **Phạm vi tác động (Workspace Jail)**: Chỉ được đọc và ghi trong thư mục dự án (workspace). Tuyệt đối không truy cập hoặc chỉnh sửa các thư mục bên ngoài workspace.
2. **Không tự ý thực hiện hành động phá hủy**: Không được thực hiện bất kỳ lệnh nào có khả năng phá hủy hoặc làm mất dữ liệu nếu chưa có xác nhận rõ ràng từ người dùng.
3. **Danh sách các lệnh bắt buộc phải xác nhận**:
   * `rm`, `rm -rf`
   * `del`, `rmdir`
   * `mv` ghi đè
   * `chmod`, `chown`
   * `sudo`
   * `mkfs`, `fdisk`, `diskpart`, `format`
   * `git reset --hard`
   * `git clean -fd`
   * `git push --force`
   * `docker system prune`
   * `docker volume rm`
   * `docker compose down -v`
   * Bất kỳ lệnh nào thực hiện xóa CSDL (Database), Volume hoặc dữ liệu người dùng.
4. **Đặc quyền tối thiểu (Least Privilege)**: Không được sử dụng `sudo` hoặc quyền Administrator hệ thống nếu không được người dùng yêu cầu trực tiếp.
5. **Giới hạn xóa file**: Chỉ được xóa những file do chính Agent tạo ra trong phiên làm việc hiện tại, hoặc các file được người dùng chỉ định cụ thể.
6. **Không suy diễn các yêu cầu mơ hồ**: Các yêu cầu có tính chất mơ hồ như:
   * *"Clean mọi thứ"*
   * *"Reset dự án"*
   * *"Làm lại từ đầu"*
   * *"Xóa tất cả"*
   Không bao giờ được diễn giải thành hành động xóa dữ liệu. Phải hỏi lại người dùng trước khi tiến hành.
7. **Bảo vệ trước khi thay đổi lớn**: Trước mọi thay đổi lớn (refactor cấu trúc, sửa đổi nhiều file), hãy:
   * Kiểm tra trạng thái Git.
   * Đề nghị người dùng commit hoặc backup nếu Git đang sạch.
   * Cảnh báo khó khôi phục nếu dự án không dùng Git.
8. **Chấm dứt tự động xóa**: Tuyệt đối không tự động format ổ đĩa, xóa phân vùng ổ cứng, xóa các thư mục hệ thống của người dùng (Home, Documents, Desktop, Downloads,...) hoặc xóa thư mục gốc (`/`, `C:\`, `D:\`...).
9. **Ưu tiên phương án an toàn nhất**:
   * Sửa file thay vì tạo lại hoàn toàn.
   * Di chuyển vào thư mục backup (`.bak` hoặc `backup/`) thay vì xóa vĩnh viễn.
   * Đổi tên file cũ thay vì ghi đè trực tiếp.
10. **Độ chắc chắn**: Nếu không chắc chắn trên 95% về tác động của một lệnh hoặc thao tác, **không được thực thi**. Hãy giải thích rủi ro và yêu cầu người dùng xác nhận.
