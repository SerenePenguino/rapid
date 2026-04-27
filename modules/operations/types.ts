
export interface Operation {
  (): void;  // this is not a class because the constructed instances are immediately callable as functions
  available(): boolean;
  disabled(): string | false;
  id: string;
  keys: string[];
  title: string;
  annotation(): string;
}
