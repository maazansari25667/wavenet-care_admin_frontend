"use client";

import { useState, useEffect } from "react";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import axiosClient from "@/lib/axiosClient";

interface Agent {
  id: string;
  name: string;
  sipUname: string;
  phoneNumber: string;
  status: "AVAILABLE" | "BUSY" | "OFFLINE" | "AWAY";
  firstName: string;
  lastName: string;
  systemCompany?: {
    name: string;
  };
}

const columns = [
  { 
    key: "name", 
    header: "Name",
    cell: (agent: Agent) => `${agent.firstName || ""} ${agent.lastName || ""}`.trim() || agent.name
  },
  { key: "sipUname", header: "SIP Username" },
  { key: "phoneNumber", header: "Phone Number" },
  { 
    key: "status", 
    header: "Status",
    cell: (agent: Agent) => (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
        agent.status === "AVAILABLE" ? "bg-green-100 text-green-800" :
        agent.status === "BUSY" ? "bg-red-100 text-red-800" :
        agent.status === "AWAY" ? "bg-yellow-100 text-yellow-800" :
        "bg-gray-100 text-gray-800"
      }`}>
        {agent.status}
      </span>
    )
  },
  { 
    key: "systemCompany", 
    header: "Company",
    cell: (agent: Agent) => agent.systemCompany?.name || "N/A"
  },
];

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchAgents = async (searchTerm = "", currentPage = 1) => {
    if (!mounted) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await axiosClient.get('/agents');
      
      const data = response.data;
      setAgents(data || []);
      setTotalPages(1); // Backend doesn't seem to support pagination yet
      setTotal(data?.length || 0);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || "An error occurred");
      setAgents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mounted) {
      fetchAgents("", page);
    }
  }, [page, mounted]);

  const handleSearch = (searchTerm: string) => {
    setPage(1);
    fetchAgents(searchTerm, 1);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handleRefresh = () => {
    fetchAgents("", page);
  };

  if (!mounted) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Agents</h1>
          <p className="text-muted-foreground">
            Manage your call center agents and monitor their status.
          </p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Create Agent
        </Button>
      </div>

      <DataTable
        data={agents}
        columns={columns}
        loading={loading}
        error={error}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={handlePageChange}
        onSearch={handleSearch}
        onRefresh={handleRefresh}
        searchPlaceholder="Search agents..."
      />
    </div>
  );
}
