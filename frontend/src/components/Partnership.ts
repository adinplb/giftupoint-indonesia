export interface Partner {
  id: string; 
  name: string;
  logo: string;
}

export interface Review {
  id: number;
  name: string;
  role: string;
  content: string;
  impact: string;
  avatar: string; 
}

export const PARTNERS: Partner[] = [
  { id: 'wakijan', name: "Wakijan Coffee", logo: "/img/wakijan-logo.png" },
];

export const REVIEWS: Review[] = [
  {
    id: 1,
    name: "Andi Wijaya",
    role: "Owner, Wakijan Coffee",
    content: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    impact: "+35% Retention",
    avatar: "☕"
  },
];