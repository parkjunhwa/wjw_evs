namespace WJW_EVS.DTO.Common
{
    public class EVS_CM0011 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public WJW_EVS.Entities.WJS_EVS_FI03H WJS_EVS_FI03H { get; set; } = new();
        public WJW_EVS.Entities.WJS_EVS_FI04H WJS_EVS_FI04H { get; set; } = new();
        public List<WJW_EVS.Entities.SelectListItem> AUTHGBN2_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.SelectListItem> AUTHGBN_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.EVS_CM0011_grd1> EVS_CM0011_grd1 { get; set; } = new();
    }
    public class EVS_CM0012 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.SelectListItem> AUTHACTION_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.SelectListItem> AUTHGBN_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.EVS_CM0012_grd1> EVS_CM0012_grd1 { get; set; } = new();
    }
    public class HTO_CM0100 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.WJW_HTO_CM0100_GRID> WJW_HTO_CM0100_GRID { get; set; } = new();
    }
    public class HTO_CM0110 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.WJW_HTO_CM0110_GRID> WJW_HTO_CM0110_GRID { get; set; } = new();
    }
    public class HTO_CM0150 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.SelectListItem> POPUP_RESULT_LIST { get; set; } = new();
    }
}
