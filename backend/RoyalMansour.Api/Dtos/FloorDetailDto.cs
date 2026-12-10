namespace RoyalMansour.Api.Dtos;

public record FloorDetailDto(byte Number, string Kind, string Label, IReadOnlyList<UnitDto> Units);
