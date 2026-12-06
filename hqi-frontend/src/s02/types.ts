export type Category={id:string;name:string;department:string;slaMinutes:number};
export type Hotel={id:string;name:string};
export type Options={hotels:Hotel[];categories:Category[];departments:Hotel[]};
export type Complaint={id:string;hotelId:string;hotelName:string;departmentId:string;department:string;categoryId:string;category:string;room:string;description:string;action:string|null;status:string;source:string;slaMinutes:number;createdAt:string;slaStartedAt:string;closedAt:string|null;guestConfirm:string|null;escalationAfom:number;escalationQuality:number;qualityNotification:number};
export type Sample={id:string;hotelId:string;complaintId:string;businessDate:string;verifiedAt:string|null;result:string|null};
export const guestLink=(token:string)=>`${location.origin}${location.pathname}?complaint=1#guest=${encodeURIComponent(token)}`;
