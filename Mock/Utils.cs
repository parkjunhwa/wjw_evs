namespace WJW_EVS
{
    public static class Utils
    {
        public static string ToString(object? value) => value?.ToString() ?? string.Empty;

        public static int ToInt(object? value)
        {
            if (value == null) return 0;
            return int.TryParse(value.ToString(), out var result) ? result : 0;
        }

        public static decimal ToDecimal(object? value)
        {
            if (value == null) return 0;
            return decimal.TryParse(value.ToString(), out var result) ? result : 0;
        }

        public static bool boolConvert(object? value)
        {
            if (value == null) return false;
            if (value is bool b) return b;
            var text = value.ToString()?.Trim();
            return text is "Y" or "y" or "1" or "true" or "True";
        }

        public static global::DevExtreme.AspNet.Mvc.HorizontalAlignment ToHorizontalAlignment(string? align)
        {
            return align?.ToLowerInvariant() switch
            {
                "center" => global::DevExtreme.AspNet.Mvc.HorizontalAlignment.Center,
                "right" => global::DevExtreme.AspNet.Mvc.HorizontalAlignment.Right,
                _ => global::DevExtreme.AspNet.Mvc.HorizontalAlignment.Left,
            };
        }
    }
}
