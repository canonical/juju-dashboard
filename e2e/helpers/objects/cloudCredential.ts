import type { User } from "../auth";

export class CloudCredential {
  constructor(
    public name: string,
    public cloud: string,
    public owner: User,
  ) {}
}
