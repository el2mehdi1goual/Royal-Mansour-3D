namespace RoyalMansour.Api.Dtos;

public record GuestDetailDto(GuestDto Guest, IReadOnlyList<ReservationDto> Reservations);
