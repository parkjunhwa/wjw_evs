namespace WJW_EVS.Models.Home
{

    public class Dashboard : WJW_EVS.Models.MockFormPropertyBase
    {
        public List<WJW_EVS.Entities.DASHBOARD_CHART01_Item> DASHBOARD_CHART01 { get; set; } = new();
        public WJW_EVS.Entities.DASHBOARD_DATA_Item DASHBOARD_DATA { get; set; } = new();
        public List<WJW_EVS.Entities.DASHBOARD_APPOINT_CALENDAR_Item> DASHBOARD_APPOINT_CALENDAR { get; set; } = new();
        public string? USERNM { get; set; }
    }

}
