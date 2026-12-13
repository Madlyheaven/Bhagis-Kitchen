export const CHAT_QUESTION_LIMIT = 400;

export type StoreChatReply = {
  text: string;
  links: { label: string; href: string; group?: string }[];
};
