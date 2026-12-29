export type StaffType = "Teaching" | "Non-teaching";

export interface StaffMember {
  id: string;
  name: string;
  type: StaffType;
}

const slugify = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const entry = (name: string, type: StaffType): StaffMember => ({
  id: slugify(name),
  name,
  type,
});

export const staff: StaffMember[] = [
  // Teaching
  entry("Marada Satya Prakash", "Teaching"),
  entry("Rajamudili Venkata Ramanayya Patrudu", "Teaching"),
  entry("Anga Padmalatha", "Teaching"),
  entry("Gonna Srivani", "Teaching"),
  entry("M Lavanya", "Teaching"),
  entry("Jammala Haritha", "Teaching"),
  entry("Venkata Srividya A", "Teaching"),
  entry("Koilada Hari Vinay", "Teaching"),
  entry("Kola Devi Priya", "Teaching"),
  entry("Maddila Sai Priya", "Teaching"),
  entry("Boddeti Aruna", "Teaching"),
  entry("P. Jayadevi", "Teaching"),
  entry("Poodi Santhi", "Teaching"),
  entry("N.V.S. Subba Lakshmi", "Teaching"),
  entry("Pediredla Rama Devi", "Teaching"),
  entry("Kottapalli Sanyasi Rao", "Teaching"),
  entry("Tikkada Meghanath", "Teaching"),
  entry("Vemuri Viswa Kiranmayi", "Teaching"),
  entry("Mallady Chandra Shekhar (Sastry)", "Teaching"),
  entry("Gallavilla Suguna", "Teaching"),
  entry("B. Tirupathi Rao", "Teaching"),
  entry("K. Siva Krishna", "Teaching"),
  entry("S. Sujatha", "Teaching"),
  entry("Talisetti Sai Ratnam", "Teaching"),
  entry("Mudili Deena Manohar Das", "Teaching"),

  // Non-teaching
  entry("J Sarita Kumari", "Non-teaching"),
  entry("Renuka Kumari Dolai", "Non-teaching"),
  entry("Andhavarapu Gayatri", "Non-teaching"),
  entry("Allu Venkata Lokesh", "Non-teaching"),
  entry("Labba Pavani", "Non-teaching"),
  entry("Surada Shivani", "Non-teaching"),
  entry("Vantakula Manga", "Non-teaching"),
  entry("B. Srinivasa Rao", "Non-teaching"),
  entry("S.M. Naidu", "Non-teaching"),
  entry("Varigonda Shashikala", "Non-teaching"),
  entry("Ch. Sarath", "Non-teaching"),
  entry("Injeti Veeranna", "Non-teaching"),
  entry("D Santha Kumari", "Non-teaching"),
  entry("Suri Lavanya", "Non-teaching"),
  entry("Ganta Leela Rani", "Non-teaching"),
  entry("Anandasu Rajani", "Non-teaching"),
  entry("Potnuru Manga", "Non-teaching"),
  entry("Gona Konda Babu", "Non-teaching"),
  entry("Velidhi Jamuna Rani", "Non-teaching"),
  entry("Gujju Revathi Devi", "Non-teaching"),
];

export const getStaffById = (id: string): StaffMember | undefined =>
  staff.find((member) => member.id === id);
