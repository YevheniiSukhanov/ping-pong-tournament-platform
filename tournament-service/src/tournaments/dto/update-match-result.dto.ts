export class UpdateMatchResultDto {
  score1: number;
  score2: number;
  status: 'completed' | 'ongoing'; // Статус матчу
}