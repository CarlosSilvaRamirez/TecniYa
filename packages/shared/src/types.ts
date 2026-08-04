import type { Database } from "./database.types";

/** Atajos a las filas de las tablas más usadas. */
export type Tables = Database["public"]["Tables"];
export type Enums = Database["public"]["Enums"];

export type Profile = Tables["profiles"]["Row"];
export type Technician = Tables["technicians"]["Row"];
export type Trade = Tables["trades"]["Row"];
export type ServiceRequest = Tables["service_requests"]["Row"];
export type RequestOffer = Tables["request_offers"]["Row"];
export type Job = Tables["jobs"]["Row"];
export type Payment = Tables["payments"]["Row"];
export type Payout = Tables["payouts"]["Row"];
export type Rating = Tables["ratings"]["Row"];
export type Dispute = Tables["disputes"]["Row"];
export type Notification = Tables["notifications"]["Row"];

export type UserRole = Enums["user_role"];
export type TechStatus = Enums["tech_status"];
export type RequestStatus = Enums["request_status"];
export type OfferStatus = Enums["offer_status"];
export type PaymentStatus = Enums["payment_status"];
