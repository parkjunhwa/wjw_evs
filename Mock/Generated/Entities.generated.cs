namespace WJW_DTO.Entities.Common
{
    public class OADM
    {
        public string? DALIGN_TEXT { get; set; } = "left";
        public string? DALIGN_DATE { get; set; } = "left";
        public string? DALIGN_SUM { get; set; } = "left";
        public string? DALIGN_CODE { get; set; } = "left";
        public string? DALIGN_NUMBER { get; set; } = "right";
        public string? DALIGN_PERCENT { get; set; } = "right";
        public string? DALIGN_PRICE { get; set; } = "right";
        public string? DALIGN_QTY { get; set; } = "right";
        public string? FORMAT_SUM { get; set; } = "#,##0";
        public string? FORMAT_NUMBER { get; set; } = "#,##0";
        public string? FORMAT_PERCENT { get; set; } = "#,##0.##";
        public string? FORMAT_PRICE { get; set; } = "#,##0";
        public string? FORMAT_QTY { get; set; } = "#,##0";
        public string? FORMAT_RATE { get; set; } = "#,##0.##";
        public string? FORMAT_MEASURE { get; set; } = "#,##0.##";
        public string? DATE_FORMAT { get; set; } = "yyyy-MM-dd";
    }

    public class ODIM
    {
        public bool DIM1ACTIVE { get; set; } = true;
        public bool DIM2ACTIVE { get; set; } = true;
        public bool DIM3ACTIVE { get; set; } = true;
        public bool DIM4ACTIVE { get; set; } = true;
        public bool DIM5ACTIVE { get; set; } = true;
        public string? DIM1DESC { get; set; } = "DIM1";
        public string? DIM2DESC { get; set; } = "DIM2";
        public string? DIM3DESC { get; set; } = "DIM3";
        public string? DIM4DESC { get; set; } = "DIM4";
        public string? DIM5DESC { get; set; } = "DIM5";
    }
}

namespace WJW_EVS.Entities
{
    public class SelectListItem
    {
        public string? Value { get; set; }
        public string? Text { get; set; }
        public bool Selected { get; set; }
    }

    public partial class WJS_SBT01M
    {
        public string? SBTCD { get; set; }
        public string? SBTNM { get; set; }
    }

    public class WJW_SYSUSERROLE
    {
        public string? ROLEGROUP { get; set; }
    }

    public partial class AuthInfo
    {
        public WJW_DTO.Entities.Common.OADM? OADM { get; set; } = new();
        public WJW_DTO.Entities.Common.ODIM? ODIM { get; set; } = new();
        public List<WJW_SYSUSERROLE> WJW_SYSUSERROLE { get; set; } = new();
        public WJS_SBT01M? WJS_SBT01M { get; set; } = new();
        public string? DBMS { get; set; } = "MSSQL";
    }

    public partial class WJW_SYSCOM_FIELD_H : GridRowBase
    {
        public string? FIELDID { get; set; }
        public string? FIELDNM { get; set; }
        public string? FIELDTYPE { get; set; }
    }

    public partial class WJW_SYSCOM_FIELD_L : GridRowBase
    {
        public string? FIELDID { get; set; }
        public string? FIELDNM { get; set; }
        public string? FIELDTYPE { get; set; }
    }
}
