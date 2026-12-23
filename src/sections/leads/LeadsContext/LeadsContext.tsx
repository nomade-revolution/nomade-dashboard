import React, { createContext, useCallback, useState } from "react";
import { isHttpSuccessResponse } from "../../shared/utils/typeGuards/typeGuardsFunctions";
import {
  FilterParams,
  PaginationStucture,
} from "sections/shared/interfaces/interfaces";
import { HttpResponseInterface } from "@core";
import { LeadsRepository } from "modules/leads/domain/LeadsRepository";
import { Lead, LeadsApiResponse } from "modules/leads/domain/Leads";
import {
  createLead as createLeadApplication,
  getLeads,
  getLeadsBadge,
  getLeadsForm,
  sendLeadLink,
} from "modules/leads/application/leads";
import { CreateLeadPayload } from "modules/leads/domain/LeadsRepository";
import { CompanyRegisterStructure } from "modules/user/domain/User";
import { OrderItem } from "sections/user/UserContext/UserContext";

export type LeadLinkStatus =
  | "loading"
  | "valid"
  | "expired"
  | "invalid"
  | "error";

interface ContextState {
  leads: Lead[];
  lead: CompanyRegisterStructure;
  loading: boolean;
  linkStatus: LeadLinkStatus;
  setLinkStatus: (status: LeadLinkStatus) => void;
  error: string | null;
  isSuccess: boolean;
  pagination: PaginationStucture;
  getLeadsPaginated: (
    page: number,
    per_page: number,
    params: FilterParams,
  ) => void;
  setOrder: (order: OrderItem) => void;
  order: OrderItem;
  sendLinkForLead: (lead_id: number) => Promise<HttpResponseInterface<Lead>>;
  getLeadFromHash: (hash: string) => void;
  badgeCount: number;
  getLeadsStatusBadge: () => void;
  setBadgeCount: (count: number) => void;
  markLeadRead: (id: number | string) => Promise<unknown>;
  createLead: (payload: CreateLeadPayload) => Promise<unknown>;
}

export const LeadsContext = createContext<ContextState>({} as ContextState);

export const LeadsContextProvider = ({
  children,
  repository,
}: React.PropsWithChildren<{
  repository: LeadsRepository<LeadsApiResponse>;
}>) => {
  const [order, setOrder] = useState<OrderItem>({} as OrderItem);

  const [leads, setLeads] = useState<Lead[]>([]);
  const [lead, setLead] = useState<CompanyRegisterStructure>(
    {} as CompanyRegisterStructure,
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [linkStatus, setLinkStatus] = useState<LeadLinkStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [badgeCount, setBadgeCount] = useState<number>(0);
  const [pagination, setPagination] = useState<PaginationStucture>(
    {} as PaginationStucture,
  );
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  const getLeadsPaginated = useCallback(
    async (page: number, per_page: number, params: FilterParams) => {
      setLoading(true);
      setError(null);

      const response = await getLeads(repository, page, per_page, params);
      if (isHttpSuccessResponse(response)) {
        setLeads(response.data.leads);
        setPagination(response.data.pagination);
      }
      setLoading(false);
    },
    [repository],
  );

  const sendLinkForLead = async (lead_id: number) => {
    const response = await sendLeadLink(repository, lead_id);

    setIsSuccess(response.success);

    return response;
  };

  const getLeadsStatusBadge = useCallback(async () => {
    const response = await getLeadsBadge(repository);
    if (isHttpSuccessResponse(response)) {
      setBadgeCount(response.data);
    }

    return response;
  }, [repository]);

  const getLeadFromHash = useCallback(
    async (hash: string) => {
      setLoading(true);
      setLinkStatus("loading");
      try {
        const response = await getLeadsForm(repository, hash);
        if (isHttpSuccessResponse(response)) {
          setLead(response.data);
          setLinkStatus("valid");
        } else if (
          "error_code" in response &&
          response.error_code === "LINK_EXPIRED"
        ) {
          setLinkStatus("expired");
        } else if (
          "error_code" in response &&
          response.error_code === "LINK_INVALID"
        ) {
          setLinkStatus("invalid");
        } else {
          setLinkStatus("error");
        }
        setIsSuccess(response.success);
        setTimeout(() => setIsSuccess(false), 3000);

        return response;
      } catch {
        setLinkStatus("error");
      } finally {
        setLoading(false);
      }
    },
    [repository],
  );

  const createLead = useCallback(
    async (payload: CreateLeadPayload) => {
      const response = await createLeadApplication(repository, payload);
      setIsSuccess(response.success);
      return response;
    },
    [repository],
  );

  const markLeadRead = useCallback(
    async (id: number | string) => {
      const response = await repository.markLeadRead(id);

      // Update the local state if the API returns the updated lead
      if (
        isHttpSuccessResponse(response) &&
        response.data &&
        typeof response.data === "object" &&
        response.data !== null &&
        "id" in response.data
      ) {
        const updatedLead = response.data as Lead;
        setLeads((prevLeads) =>
          prevLeads.map((lead) =>
            lead.id === updatedLead.id ? updatedLead : lead,
          ),
        );

        // Refresh badge count after successful update
        await getLeadsStatusBadge();
      }

      return response;
    },
    [repository, getLeadsStatusBadge],
  );

  setTimeout(() => setIsSuccess(false), 2000);

  return (
    <LeadsContext.Provider
      value={{
        leads,
        lead,
        loading,
        linkStatus,
        setLinkStatus,
        error,
        isSuccess,
        pagination,
        badgeCount,
        getLeadsStatusBadge,
        getLeadsPaginated,
        sendLinkForLead,
        getLeadFromHash,
        order,
        setOrder,
        setBadgeCount,
        markLeadRead,
        createLead,
      }}
    >
      {children}
    </LeadsContext.Provider>
  );
};
