namespace WJW_EVS.Entities;

public partial class WJW_SYSCOM_FIELD_H
{
    public string? INPUTTYPE { get; set; }
    public string? TITLE { get; set; }
    public new int? MAXFIELDSIZE { get; set; }
    public new List<WJW_SYSCOM_FIELD_L> WJW_SYSCOM_FIELD_L { get; set; } = new();
}

public partial class WJW_SYSCOM_FIELD_L
{
    public string? COLTXT { get; set; }
    public string? COLVAL { get; set; }
}
