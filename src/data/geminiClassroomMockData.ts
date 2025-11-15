// Mock data for the redesigned Gemini CBSE Classroom application

export const mockRootProps = {
  fallbackApiKey: "sk-demo-abc***xyz" as const,
  availableClasses: [
    "Class 1", "Class 2", "Class 3", "Class 4", "Class 5", "Class 6", 
    "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12"
  ] as const,
  availableSubjects: [
    "Mathematics", "Science", "English", "Social Science", "Hindi", 
    "History", "Geography", "Physics", "Chemistry", "Biology"
  ] as const,
  sampleFiles: [
    {
      file_id: "sample-1",
      filename: "Mathematics_Class_6.pdf",
      pages: 245,
      uploaded_at: "2024-01-15T10:30:00Z"
    },
    {
      file_id: "sample-2", 
      filename: "Science_Textbook.pdf",
      pages: 180,
      uploaded_at: "2024-01-15T11:45:00Z"
    }
  ],
  sampleExpansion: {
    expansion_id: "exp-123",
    expansion_text: "**Summary:** This passage explains the concept of fractions and their representation.\n\n**Detailed Explanation:**\n1. A fraction represents a part of a whole\n2. The numerator shows how many parts we have\n3. The denominator shows total parts\n\n**Examples:**\n- 1/2 means one part out of two equal parts\n- 3/4 means three parts out of four equal parts\n\n**Practice Questions:**\n1. What fraction represents half of a pizza?\n2. If you eat 2 slices out of 8, what fraction did you eat?\n\n**Real-world Application:**\nFractions are used in cooking recipes, measuring ingredients, and dividing resources fairly.",
    model: "gemini-1.5-flash" as const,
    tokens_used: 150,
    created_at: "2024-01-15T12:00:00Z"
  },
  sampleChat: [
    {
      message_id: "msg-1",
      role: "assistant" as const,
      text: "I've explained fractions above. Do you have any specific questions about this concept?",
      created_at: "2024-01-15T12:01:00Z"
    },
    {
      message_id: "msg-2", 
      role: "user" as const,
      text: "Can you give me more examples of fractions in daily life?",
      created_at: "2024-01-15T12:02:00Z"
    },
    {
      message_id: "msg-3",
      role: "assistant" as const, 
      text: "Sure! Here are more examples:\n- Time: 1/4 hour = 15 minutes\n- Money: 1/2 of ₹100 = ₹50\n- Sports: 3/4 of a football match = 45 minutes out of 60\n- Food: 2/3 of a chocolate bar",
      created_at: "2024-01-15T12:03:00Z"
    }
  ],
  initialSettings: {
    selectedClass: "Class 6" as const,
    selectedSubject: "Science" as const,
    isDarkMode: false,
    showOnboarding: true
  }
};