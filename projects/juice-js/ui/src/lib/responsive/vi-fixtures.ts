// Vietnamese long-text fixtures: one set for the specs and the Storybook stories (not exported from the package).
// Vietnamese runs about 30% longer than English and stacks diacritics above and below (ệ, ượ, ỹ): each string here is a
// realistic UI text, chosen long, so it exercises wrapping, line height and overflow at 320–375px.
export const VI = {
  button: 'Lưu thay đổi và gửi thông báo cho người trực',
  buttonShort: 'Lưu thay đổi',
  buttonCancel: 'Hủy bỏ',
  label: 'Tên dịch vụ được giám sát trong môi trường sản xuất',
  hint: 'Dùng tên ngắn gọn, viết thường; tên này xuất hiện trong mọi cảnh báo và báo cáo gửi đến nhóm trực.',
  error: 'Tên dịch vụ đã tồn tại trong không gian làm việc này. Hãy chọn một tên khác.',
  checkbox: 'Gửi thông báo khẩn cấp cho người trực khi mức độ nghiêm trọng từ Cao trở lên',
  placeholder: 'Chọn mức độ nghiêm trọng',
  options: [
    'Thấp: chỉ ghi nhận, không gửi thông báo',
    'Trung bình: gửi thông báo trong giờ làm việc',
    'Cao: gửi thông báo ngay lập tức cho người trực',
    'Nghiêm trọng: gọi điện cho người trực và trưởng nhóm',
  ],
  menu: ['Tổng quan', 'Cảnh báo', 'Dịch vụ', 'Nhật ký', 'Cài đặt'],
  /** A word with no break opportunity wider than a phone: ids and URLs must still break. */
  id: 'thanh-toan-quoc-te-dich-vu-xac-thuc-giao-dich-ngan-hang-v2',
} as const;
