namespace WJW_EVS.Entities.SYS
{
    public class WJW_SY0010 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.WJW_EVS_SYSTEM_H> WJW_EVS_SYSTEM_H { get; set; } = new();
    }
    public class WJW_SY0011 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public WJW_EVS.Entities.WJW_EVS_SYSTEM_H WJW_EVS_SYSTEM_H { get; set; } = new();
        public List<WJW_EVS.Entities.SelectListItem> DATATYPE_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSTEM_L> WJW_EVS_SYSTEM_L { get; set; } = new();
    }
    public class WJW_SY0020 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.WJW_EVS_SYSMENU> WJW_EVS_SYSMENU { get; set; } = new();
    }
    public class WJW_SY0030 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.WJW_EVS_SYSCODE_H> WJW_EVS_SYSCODE_H { get; set; } = new();
    }
    public class WJW_SY0031 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public WJW_EVS.Entities.WJW_EVS_SYSCODE_H WJW_EVS_SYSCODE_H { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSCODE_L> WJW_EVS_SYSCODE_L { get; set; } = new();
    }
    public class WJW_SY0040 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.WJW_EVS_SYSCOMP> WJW_EVS_SYSCOMP { get; set; } = new();
    }
    public class WJW_SY0041 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public WJW_EVS.Entities.WJW_EVS_SYSCOMP WJW_EVS_SYSCOMP { get; set; } = new();
        public List<WJW_EVS.Entities.SelectListItem> DBMS_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSFIELD> WJW_EVS_SYSFIELD { get; set; } = new();
    }
    public class WJW_SY0050 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.WJW_EVS_SYSUSER> WJW_EVS_SYSUSER { get; set; } = new();
    }
    public class WJW_SY0051 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public WJW_EVS.Entities.WJW_EVS_SYSUSER WJW_EVS_SYSUSER { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSCOMP_USER> WJW_EVS_SYSCOMP_USER { get; set; } = new();
    }
    public class WJW_SY0060 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.SelectListItem> CMP_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.SelectListItem> SYS_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_SY0060_L> WJW_SY0060_L { get; set; } = new();
    }
    public class WJW_SY0061 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public WJW_EVS.Entities.WJW_EVS_SYSCOM_CONFIG_H WJW_EVS_SYSCOM_CONFIG_H { get; set; } = new();
        public List<WJW_EVS.Entities.SelectListItem> DATATYPE_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSCOM_CONFIG_L_CMP> WJW_EVS_SYSCOM_CONFIG_L_CMP { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSCOM_FORM> WJW_EVS_SYSCOM_FORM { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSCOM_MENU> WJW_EVS_SYSCOM_MENU { get; set; } = new();
    }
    public class WJW_SY0070 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.WJW_EVS_SYSCODE_COMP_H> WJW_EVS_SYSCODE_COMP_H { get; set; } = new();
    }
    public class WJW_SY0071 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public WJW_EVS.Entities.WJW_EVS_SYSCODE_COMP_H WJW_EVS_SYSCODE_COMP_H { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSCODE_COMP_L> WJW_EVS_SYSCODE_COMP_L { get; set; } = new();
    }
    public class WJW_SY0080 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.SelectListItem> CMP_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.SelectListItem> SYS_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSROLEGROUP> WJW_EVS_SYSROLEGROUP { get; set; } = new();
    }
    public class WJW_SY0081 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public WJW_EVS.Entities.WJW_EVS_SYSROLEGROUP WJW_EVS_SYSROLEGROUP { get; set; } = new();
        public List<WJW_EVS.Entities.SelectListItem> CMP_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.SelectListItem> SYS_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.SelectListItem> USERTYPE_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSROLE_FORM> WJW_EVS_SYSROLE_FORM { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSROLE_MENU> WJW_EVS_SYSROLE_MENU { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSUSERROLE> WJW_EVS_SYSUSERROLE { get; set; } = new();
    }
    public class WJW_SY0090 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.WJW_EVS_SYSFORM> WJW_EVS_SYSFORM { get; set; } = new();
    }
    public class WJW_SY0100 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.SelectListItem> TABLE_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSCOM_FIELD_H> WJW_EVS_SYSCOM_FIELD_H { get; set; } = new();
    }
    public class WJW_SY0101 : global::WJW_EVS.Models.MockFormPropertyBase
    {
        public WJW_EVS.Entities.WJW_EVS_SYSCOM_FIELD_H WJW_EVS_SYSCOM_FIELD_H { get; set; } = new();
        public List<WJW_EVS.Entities.SelectListItem> FIELDTYPE_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.SelectListItem> TABLE_LIST { get; set; } = new();
        public List<WJW_EVS.Entities.WJW_EVS_SYSCOM_FIELD_L> WJW_EVS_SYSCOM_FIELD_L { get; set; } = new();
    }
}
