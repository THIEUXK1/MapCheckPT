using System.ComponentModel.DataAnnotations;

namespace MapCheckPT.Models;

/// <summary>Dữ liệu form "Lưu địa điểm".</summary>
public sealed class SavePlaceRequest
{
    [Required(ErrorMessage = "Nhập tên địa điểm.")]
    [StringLength(100, ErrorMessage = "Tên tối đa 100 ký tự.")]
    public string? Name { get; set; }

    [StringLength(500, ErrorMessage = "Ghi chú tối đa 500 ký tự.")]
    public string? Note { get; set; }

    [Required]
    [Range(-90, 90, ErrorMessage = "Vĩ độ không hợp lệ.")]
    public double? Lat { get; set; }

    [Required]
    [Range(-180, 180, ErrorMessage = "Kinh độ không hợp lệ.")]
    public double? Lng { get; set; }
}
