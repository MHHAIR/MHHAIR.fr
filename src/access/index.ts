import type { Access, FieldAccess } from "payload";

export const isOwner: Access = ({ req }) => req.user?.role === "owner";

export const isOwnerField: FieldAccess = ({ req }) => req.user?.role === "owner";

export const anyone: Access = () => true;

/** Owner sees everything; a student only sees documents attached to their account. */
export const ownerOrOwnDocs: Access = ({ req }) => {
  if (!req.user) return false;
  if (req.user.role === "owner") return true;
  return { user: { equals: req.user.id } };
};

/** Same idea for the users collection, where the document is the account itself. */
export const ownerOrSelf: Access = ({ req }) => {
  if (!req.user) return false;
  if (req.user.role === "owner") return true;
  return { id: { equals: req.user.id } };
};
