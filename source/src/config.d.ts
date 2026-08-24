interface Window {
  QTAROT_CONFIG?: {
    aiEndpoint?: string;
  };
}

declare module "*.webp?inline" {
  const dataUrl: string;
  export default dataUrl;
}
