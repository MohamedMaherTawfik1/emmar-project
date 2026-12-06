import { Entity, PrimaryColumn } from 'typeorm';

@Entity('user_hotels') export class UserHotel {
  @PrimaryColumn({name:'user_id',length:64}) userId!: string;
  @PrimaryColumn({name:'hotel_id',length:64}) hotelId!: string;
}
