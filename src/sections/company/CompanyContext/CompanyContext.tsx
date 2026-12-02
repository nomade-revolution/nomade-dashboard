import React, {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { CompanyRepository } from "@company/domain/CompanyRepository";
import {
  deleteCompany,
  getCompaniesBadge,
  getCompanyById,
  registerCompany,
  getCompanies,
  postNewCompany,
  editCompany,
  getCompaniesWithPagination,
  getCompanyOptions,
  registerBaseCompany,
} from "@company/application/company";
import { HttpResponseInterface } from "@core";
import { isHttpSuccessResponse } from "sections/shared/utils/typeGuards/typeGuardsFunctions";
import { CompaniesApiResponse, Company } from "modules/user/domain/User";
import { PaginationStucture } from "sections/shared/interfaces/interfaces";
import { OrderItem } from "sections/user/UserContext/UserContext";
import {
  exportCompanies,
  exportCompanyBilling,
} from "../../../modules/company/application/company";
import { useAuthContext } from "sections/auth/AuthContext/useAuthContext";
import { FilterParams } from "../../shared/interfaces/interfaces";

export const DEFAULT_COMPANIES_ORDER: OrderItem = {
  sortTag: "created_at",
  direction: "DESC",
};

interface ContextState {
  loading: boolean;
  isSuccess: boolean;
  isError: boolean;
  company: Company;
  badgeCount: number;
  companies: Company[];
  pagination: PaginationStucture;
  orderCompanies: OrderItem;
  setOrderCompanies: (order: OrderItem) => void;
  getCompaniesWithParams: (params: FilterParams) => void;
  getCompaniesPaginated: (
    page: number,
    per_page: number,
    params?: FilterParams,
  ) => void;
  fetchCompanyOptions: (
    search?: string,
    signal?: AbortSignal,
  ) => Promise<Company[]>;
  deleteCompanyById: (company_id: number) => void;
  getCompany: (company_id: number) => void;
  fetchCompanyById: (company_id: number) => Promise<Company | null>;
  postCompany: (company: FormData) => Promise<HttpResponseInterface<Company>>;
  postBaseCompany: (company: FormData) => void;
  getCompaniesStatusBadge: () => void;
  postCompanyCms: (company: FormData) => Promise<unknown>;
  editCompanyCms: (
    company: FormData,
    id?: number,
  ) => Promise<HttpResponseInterface<Company>>;
  exportCompaniesExcel: () => void;
  exportCompanyBillingExcel: (params?: FilterParams) => void;
  setBadgeCount: (count: number) => void;
}

const readCompanyList = (data: CompaniesApiResponse | Company[]): Company[] => {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.companies) ? data.companies : [];
};

export const CompanyContext = createContext<ContextState>({} as ContextState);

export const CompanyContextProvider = ({
  children,
  repository,
}: React.PropsWithChildren<{
  repository: CompanyRepository<{ success: boolean; company: Company }>;
}>) => {
  const { token } = useAuthContext();
  const [loading, setLoading] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [isError, setIsError] = useState<boolean>(false);
  const [company, setCompany] = useState<Company>({} as Company);
  const [badgeCount, setBadgeCount] = useState<number>(0);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [pagination, setPagination] = useState<PaginationStucture>(
    {} as PaginationStucture,
  );
  const [orderCompanies, setOrderCompanies] = useState<OrderItem>(
    DEFAULT_COMPANIES_ORDER,
  );
  const searchAbortRef = useRef<AbortController | null>(null);

  const deleteCompanyById = async (company_id: number) => {
    const response = await deleteCompany(repository, company_id);

    setIsSuccess(response.success);

    return response;
  };

  const getCompany = useCallback(
    async (company_id: number) => {
      setLoading(true);
      const response = await getCompanyById(repository, company_id);

      if (isHttpSuccessResponse(response)) {
        setCompany(response.data);
        setLoading(false);
      }
      setLoading(false);

      return response;
    },
    [repository],
  );

  const fetchCompanyById = useCallback(
    async (company_id: number): Promise<Company | null> => {
      const response = await getCompanyById(repository, company_id);
      return isHttpSuccessResponse(response) ? response.data : null;
    },
    [repository],
  );

  const exportCompaniesExcel = async () => {
    const response = await exportCompanies(repository, token);

    if (response && response instanceof Blob) {
      const href = await URL.createObjectURL(response);
      const link = document.createElement("a");
      link.href = href;
      link.download = `companies`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(href);
    }
    return response;
  };
  const exportCompanyBillingExcel = async (params?: FilterParams) => {
    const response = await exportCompanyBilling(repository, token, params);

    if (response && response instanceof Blob) {
      const href = await URL.createObjectURL(response);
      const link = document.createElement("a");
      link.href = href;
      link.download = `billing`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(href);
    }
    return response;
  };
  const postCompany = async (company: FormData) => {
    setLoading(true);
    const response = await registerCompany(repository, company);
    if (isHttpSuccessResponse(response)) {
      setCompany(response.data);
      setLoading(false);
    }

    setLoading(false);
    setIsSuccess(response.success);

    return response;
  };

  const postBaseCompany = async (company: FormData) => {
    setLoading(true);
    const response = await registerBaseCompany(repository, company);

    if (isHttpSuccessResponse(response)) {
      setCompany(response.data);
      setLoading(false);
    }

    setLoading(false);
    setIsSuccess(response.success);

    return response;
  };

  const getCompaniesStatusBadge = useCallback(async () => {
    const response = await getCompaniesBadge(repository);

    if (isHttpSuccessResponse(response)) {
      setBadgeCount(response.data);
    }

    return response;
  }, [repository]);

  const getCompaniesWithParams = useCallback(
    async (params: FilterParams) => {
      searchAbortRef.current?.abort();
      searchAbortRef.current = new AbortController();
      const signal = searchAbortRef.current.signal;

      const response = await getCompanies(repository, params, signal);

      if (signal.aborted) return response;
      if (isHttpSuccessResponse(response)) {
        setCompanies(response.data);
      }

      return response;
    },
    [repository],
  );

  const fetchCompanyOptions = useCallback(
    async (search?: string, signal?: AbortSignal): Promise<Company[]> => {
      if (signal?.aborted) return [];

      const params: FilterParams = {
        order: [{ by: "company", dir: "ASC" }],
      };
      if (search) {
        params.filters = { search };
      }

      try {
        const response = await getCompanyOptions(
          repository,
          1,
          20,
          params,
          signal,
        );
        if (signal?.aborted || !isHttpSuccessResponse(response)) {
          return [];
        }
        return readCompanyList(response.data);
      } catch {
        return [];
      }
    },
    [repository],
  );

  const getCompaniesPaginated = useCallback(
    async (page: number, per_page: number, filters?: FilterParams) => {
      setLoading(true);
      const response = await getCompaniesWithPagination(
        repository,
        page,
        per_page,
        filters!,
      );

      if (isHttpSuccessResponse(response)) {
        setCompanies(response.data.companies);
        setPagination(response.data.pagination);
      }

      setLoading(false);

      return response;
    },
    [repository],
  );

  // Create/update must not flip `loading`. CompanyPage and CompanyDetailPage
  // replace the whole screen with a loader while it is true, which unmounts
  // CompanyForm and drops what the user typed. The submit button uses Formik's
  // isSubmitting. List and detail fetches still own `loading`.
  const postCompanyCms = async (company: FormData) => {
    // DEV-only debug logging
    const isDev = import.meta.env.MODE !== "production";
    if (isDev) {
      // Debug logging removed for production
    }

    const response = await postNewCompany(repository, company);

    if (isDev) {
      // Debug logging removed for production
    }

    if (isHttpSuccessResponse(response)) {
      setCompany(response.data);
      setIsSuccess(true);
      setIsError(false);
    } else {
      setIsError(true);
      setIsSuccess(false);
    }

    return response;
  };

  const editCompanyCms = async (company: FormData, id?: number) => {
    const response = await editCompany(repository, company, id!);

    if (isHttpSuccessResponse(response)) {
      setCompany(response.data);
      setIsSuccess(true);
    } else {
      setIsError(Boolean(response.error));
      setIsSuccess(false);
    }

    setTimeout(() => {
      setIsSuccess(false);
    }, 1500);
    return response;
  };

  useEffect(() => {
    setTimeout(() => {
      setIsSuccess(false);
    }, 1500);
  }, []);
  return (
    <CompanyContext.Provider
      value={{
        loading,
        isSuccess,
        isError,
        company,
        badgeCount,
        companies,
        pagination,
        orderCompanies,
        setOrderCompanies,
        getCompaniesPaginated,
        getCompaniesWithParams,
        fetchCompanyOptions,
        getCompany,
        fetchCompanyById,
        deleteCompanyById,
        postCompany,
        postBaseCompany,
        getCompaniesStatusBadge,
        postCompanyCms,
        editCompanyCms,
        exportCompaniesExcel,
        exportCompanyBillingExcel,
        setBadgeCount,
      }}
    >
      {children}
    </CompanyContext.Provider>
  );
};
