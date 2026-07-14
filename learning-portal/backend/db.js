import { Low } from "lowdb";
import { JSONFile } from "lowdb/node";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, "data", "db.json");
const adapter = new JSONFile(file);

const defaultData = {
  users: [
    // demo account so evaluators can log in instantly
    {
      id: "u_demo",
      name: "Demo Student",
      email: "demo@student.com",
      password: "demo1234",
    },
  ],
  videos: [
    {
      id: "v1",
      title: "Introduction to Photosynthesis",
      subject: "Biology",
      instructor: "Dr. Meera Rao",
      duration: 5,
      thumbnail:
        "https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=600&auto=format&fit=crop",
      url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      description:
        "How plants convert light into energy — the light and dark reactions explained step by step.",
    },
    {
      id: "v2",
      title: "Newton's Laws of Motion",
      subject: "Physics",
      instructor: "Prof. Arjun Iyer",
      duration: 6,
      thumbnail:
        "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=600&auto=format&fit=crop",
      url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4",
      description:
        "The three laws that govern motion, with worked examples for each.",
    },
    {
      id: "v3",
      title: "Data Structures: Trees & Graphs",
      subject: "Computer Science",
      instructor: "Ms. Kavya Nair",
      duration: 5,
      thumbnail:
        "https://images.unsplash.com/photo-1516116216624-53e697fedbea?q=80&w=600&auto=format&fit=crop",
      url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      description:
        "Binary trees, traversals, and an intro to graph representations.",
    },
    {
      id: "v4",
      title: "The French Revolution",
      subject: "History",
      instructor: "Dr. Leela Menon",
      duration: 6,
      thumbnail:
        "https://images.unsplash.com/photo-1461360370896-922624d12aa1?q=80&w=600&auto=format&fit=crop",
      url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4",
      description: "Causes, key events, and the aftermath of 1789.",
    },
  ],
  bookmarks: [],
  progress: [],
};

export const db = new Low(adapter, defaultData);

export async function initDb() {
  await db.read();
  db.data ||= defaultData;
  await db.write();
}
