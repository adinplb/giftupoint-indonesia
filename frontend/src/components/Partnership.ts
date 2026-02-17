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
  avatar: string; 
}

export const PARTNERS: Partner[] = [
  { id: 'wakijan', name: "Wakijan Coffee", logo: "/img/wakijan-logo.png" },
];

export const REVIEWS: Review[] = [
  {
    id: 1,
    name: "Eka Adi Hendrantya",
    role: "Finance Manage, Wakijan Coffee",
    content: "Sejak adanya giftupoint di Wakijan, saya sendiri tertarik untuk menggunakannya. Banyak benefit yang ditawarkan, sistem redeem poinnya juga jelas dan gampang dimengerti. Akses ke kasir sangat mudah karena menggunakan token random yang bisa disalin. Yang paling membantu adalah kemampuan untuk membuka dashboard kasir dan owner secara bersamaan, ini sangat mempermudah pekerjaan kami.",
    avatar: "☕"
  },
];