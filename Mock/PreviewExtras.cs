namespace WJW_EVS.Models.Common
{
    public partial class UserProfile
    {
        public WJW_EVS.Entities.WJW_EVS_SYSUSER WJW_EVS_SYSUSER { get; set; } = new();
        public string? COMPANYCD { get; set; }
        public string? USERID { get; set; }
        public string? LANG { get; set; }
    }
}

namespace WJW_EVS.Models
{
    public class HEADER
    {
        public string? BTMAN { get; set; }
        public string? CMPID { get; set; }
        public string? EMPCD { get; set; }
        public string? EMPNM { get; set; }
        public string? FAMAN { get; set; }
    }

    public class EVS_Common_Column
    {
        public string? ACCTCD { get; set; }
        public string? ACCTNM { get; set; }
        public string? CARCTP { get; set; }
        public string? CARDCD { get; set; }
        public string? CARDNM { get; set; }
        public string? CARDNO { get; set; }
        public string? CAREMPNM { get; set; }
        public string? CAREMPNO { get; set; }
        public string? CARNO { get; set; }
        public string? CCTYPECD { get; set; }
        public DateTime? DOCDT { get; set; }
        public decimal? ENTREXP_AMT { get; set; }
        public string? ENTREXP_CARDCD { get; set; }
        public string? ENTREXP_CURRENCY { get; set; }
        public string? ENTREXP_REASON { get; set; }
        public string? ENTREXP_SALTP { get; set; }
        public string? ENTREXP_USE { get; set; }
        public string? EXTREXP_EMPNM { get; set; }
        public string? FACD { get; set; }
        public string? FANM { get; set; }
        public bool PAYBLOCK { get; set; }
        public string? PRCCD1 { get; set; }
        public string? PRCCD2 { get; set; }
        public string? PRCNM1 { get; set; }
        public string? PRCNM2 { get; set; }
        public string? PRJCD { get; set; }
        public string? PRJNM { get; set; }
        public string? REMARK { get; set; }
    }

    public partial class MockFormPropertyBase
    {
        public HEADER? HEADER { get; set; } = new();
        public EVS_Common_Column? EVS_Common_Column { get; set; } = new();
    }
}

namespace WJW_EVS.Entities
{
    public partial class WJS_SBT01M
    {
        public string? BTDIM { get; set; }
    }
}
