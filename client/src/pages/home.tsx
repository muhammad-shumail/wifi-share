import { copyText } from "@/lib/clipboard";
import { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileUpload } from "@/components/ui/file-upload";
import { QRCodeComponent } from "@/components/ui/qr-code";
import { Share, Share2, Upload, Copy, QrCode, Trash2, Download, Settings, Wifi, Clock, FileText, Image, File } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface NetworkInfo {
  ip: string;
  port: string;
  fullAddress: string;
}

interface ShareItem {
  id: string;
  type: 'text' | 'file';
  title: string;
  content?: string;
  fileName?: string;
  fileSize?: number;
  expiresAt: number;
  autoExpire: boolean;
}

export default function Home() {
  const { toast } = useToast();
  const [textContent, setTextContent] = useState("");
  const [autoExpire, setAutoExpire] = useState(true);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [currentShare, setCurrentShare] = useState<ShareItem | null>(null);

  // Fetch network info
  const { data: networkInfo } = useQuery<NetworkInfo>({
    queryKey: ["/api/network"],
  });

  // Fetch shares
  const { data: shares = [] } = useQuery<ShareItem[]>({
    queryKey: ["/api/shares"],
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Text share mutation
  const textShareMutation = useMutation({
    mutationFn: async (data: { content: string; title: string; autoExpire: boolean }) => {
      const response = await apiRequest("POST", "/api/shares/text", data);
      return response.json();
    },
    onSuccess: (share) => {
      setCurrentShare(share);
      setShareModalOpen(true);
      setTextContent("");
      queryClient.invalidateQueries({ queryKey: ["/api/shares"] });
      toast({
        title: "Text shared successfully!",
        description: "Your text is now accessible via the generated link.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to share text",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  // File share mutation
  const fileShareMutation = useMutation({
    mutationFn: async (data: { file: File; autoExpire: boolean }) => {
      const formData = new FormData();
      formData.append('file', data.file);
      formData.append('autoExpire', data.autoExpire.toString());
      
      const response = await fetch('/api/shares/file', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Upload failed');
      }
      
      return response.json();
    },
    onSuccess: (share) => {
      setCurrentShare(share);
      setShareModalOpen(true);
      queryClient.invalidateQueries({ queryKey: ["/api/shares"] });
      toast({
        title: "File shared successfully!",
        description: "Your file is now accessible via the generated link.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to share file",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Clear all shares mutation
  const clearAllMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("DELETE", "/api/shares");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shares"] });
      toast({
        title: "All shares cleared",
        description: "All shared content has been removed.",
      });
    },
  });

  const handleTextShare = () => {
    if (!textContent.trim()) {
      toast({
        title: "Please enter some text",
        description: "Text content cannot be empty.",
        variant: "destructive",
      });
      return;
    }

    const title = textContent.length > 50 
      ? textContent.substring(0, 50) + "..."
      : textContent;

    textShareMutation.mutate({
      content: textContent,
      title,
      autoExpire,
    });
  };

  const handleFileUpload = useCallback((files: File[]) => {
    if (files.length === 0) return;
    
    const file = files[0];
    fileShareMutation.mutate({
      file,
      autoExpire,
    });
  }, [autoExpire, fileShareMutation]);

  const copyToClipboard = async (text: string) => {
    try {
      await copyText(text);
      toast({
        title: "Copied to clipboard!",
        description: "The link has been copied to your clipboard.",
      });
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Please copy the link manually.",
        variant: "destructive",
      });
    }
  };

  const getShareUrl = (shareId: string) => {
    return networkInfo ? `${networkInfo.fullAddress}/share/${shareId}` : `#${shareId}`;
  };

  const getTimeRemaining = (expiresAt: number) => {
    const now = Date.now();
    const remaining = expiresAt - now;
    if (remaining <= 0) return "Expired";
    
    const minutes = Math.floor(remaining / (1000 * 60));
    if (minutes < 60) return `${minutes} min left`;
    
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m left`;
  };

  const getFileIcon = (type: string, mimeType?: string) => {
    if (type === 'text') return <FileText className="w-4 h-4" />;
    if (mimeType?.startsWith('image/')) return <Image className="w-4 h-4" />;
    return <File className="w-4 h-4" />;
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Share2 className="w-4 h-4 text-primary-foreground" />
              </div>
              <h1 className="text-xl font-semibold text-gray-900">LocalShare</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              {networkInfo && (
                <div className="hidden sm:flex items-center space-x-2 bg-green-50 text-green-700 px-3 py-1.5 rounded-lg text-sm font-medium">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span>{networkInfo.ip}:{networkInfo.port}</span>
                </div>
              )}
              <Button variant="ghost" size="icon">
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Share Section */}
          <div className="lg:col-span-2 space-y-6">
            {/* Text Sharing Card */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-blue-500" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">Share Text</h2>
                    <p className="text-sm text-gray-500">Instantly share text, notes, or code snippets</p>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="relative">
                    <Textarea
                      placeholder="Paste your text, notes, or code here..."
                      value={textContent}
                      onChange={(e) => setTextContent(e.target.value)}
                      className="min-h-32 font-mono text-sm resize-none"
                      maxLength={5000}
                    />
                    <div className="absolute bottom-3 right-3 text-xs text-gray-400">
                      {textContent.length}/5000
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="text-auto-expire"
                        checked={autoExpire}
                        onCheckedChange={(checked) => setAutoExpire(checked === true)}
                      />
                      <label htmlFor="text-auto-expire" className="text-sm text-gray-600">
                        Auto-expire in 30 min
                      </label>
                    </div>
                    <Button
                      onClick={handleTextShare}
                      disabled={textShareMutation.isPending || !textContent.trim()}
                      className="flex items-center space-x-2"
                    >
                      <Share className="w-4 h-4" />
                      <span>Generate Link</span>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* File Upload Card */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center">
                    <Upload className="w-5 h-5 text-emerald-500" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">Share Files</h2>
                    <p className="text-sm text-gray-500">Upload images, documents, or any file type</p>
                  </div>
                </div>

                <FileUpload
                  onFilesSelected={handleFileUpload}
                  maxSize={100 * 1024 * 1024} // 100MB
                  disabled={fileShareMutation.isPending}
                />

                {fileShareMutation.isPending && (
                  <div className="mt-4 text-center text-sm text-gray-600">
                    Uploading file...
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Side Panel */}
          <div className="space-y-6">
            
            {/* Recent Shares */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Recent Shares</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => clearAllMutation.mutate()}
                    disabled={clearAllMutation.isPending}
                    className="text-blue-500 hover:text-blue-600"
                  >
                    Clear All
                  </Button>
                </div>
                
                <div className="space-y-3">
                  {shares.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">No recent shares</p>
                  ) : (
                    shares.map((share) => (
                      <div
                        key={share.id}
                        className="group p-3 rounded-lg border border-gray-200 hover:border-blue-200 hover:bg-blue-50 transition-all cursor-pointer"
                      >
                        <div className="flex items-start space-x-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            share.type === 'text' ? 'bg-blue-100' : share.fileName?.match(/\.(jpg|jpeg|png|gif|svg)$/i) ? 'bg-emerald-100' : 'bg-amber-100'
                          }`}>
                            <div className={`${
                              share.type === 'text' ? 'text-blue-500' : share.fileName?.match(/\.(jpg|jpeg|png|gif|svg)$/i) ? 'text-emerald-500' : 'text-amber-500'
                            }`}>
                              {getFileIcon(share.type, share.fileName)}
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {share.title}
                            </p>
                            <div className="flex items-center space-x-2 mt-1">
                              <span className="text-xs text-gray-500">
                                {formatDistanceToNow(new Date(share.expiresAt - (30 * 60 * 1000)))} ago
                              </span>
                              <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                              <span className="text-xs text-green-600">
                                {getTimeRemaining(share.expiresAt)}
                              </span>
                            </div>
                            {share.fileSize && (
                              <span className="text-xs text-gray-400">
                                {formatFileSize(share.fileSize)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0"
                              onClick={() => copyToClipboard(getShareUrl(share.id))}
                            >
                              <Copy className="w-3 h-3 text-gray-400 hover:text-blue-500" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0"
                              onClick={() => {
                                setCurrentShare(share);
                                setShareModalOpen(true);
                              }}
                            >
                              <QrCode className="w-3 h-3 text-gray-400 hover:text-emerald-500" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => networkInfo && copyToClipboard(networkInfo.fullAddress)}
                  >
                    <QrCode className="w-4 h-4 mr-3 text-purple-500" />
                    <div className="text-left">
                      <p className="font-medium">Generate QR Code</p>
                      <p className="text-xs text-gray-500">Create QR for current page</p>
                    </div>
                  </Button>

                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => clearAllMutation.mutate()}
                    disabled={clearAllMutation.isPending}
                  >
                    <Trash2 className="w-4 h-4 mr-3 text-red-500" />
                    <div className="text-left">
                      <p className="font-medium">Clear All Shares</p>
                      <p className="text-xs text-gray-500">Remove all shared content</p>
                    </div>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Network Info */}
            {networkInfo && (
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Network Info</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Local IP</span>
                      <span className="text-sm font-mono text-gray-900">{networkInfo.ip}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Port</span>
                      <span className="text-sm font-mono text-gray-900">{networkInfo.port}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Active Shares</span>
                      <span className="text-sm font-semibold text-blue-600">{shares.length}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>

      {/* Share Modal */}
      <Dialog open={shareModalOpen} onOpenChange={setShareModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center">Share Created!</DialogTitle>
          </DialogHeader>
          
          {currentShare && (
            <div className="space-y-4">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Share className="w-8 h-8 text-green-500" />
                </div>
                <p className="text-gray-600">Your content is now accessible via the link below</p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Share Link</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(getShareUrl(currentShare.id))}
                    className="text-blue-500 hover:text-blue-600"
                  >
                    <Copy className="w-3 h-3 mr-1" />
                    Copy
                  </Button>
                </div>
                <p className="font-mono text-sm text-gray-900 break-all">
                  {getShareUrl(currentShare.id)}
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <p className="text-sm font-medium text-gray-700 mb-3">QR Code</p>
                <div className="flex justify-center">
                  <QRCodeComponent value={getShareUrl(currentShare.id)} size={128} />
                </div>
              </div>

              <div className="flex items-center justify-between text-sm text-gray-600">
                <span>Expires in:</span>
                <span className="font-semibold text-orange-600">
                  {getTimeRemaining(currentShare.expiresAt)}
                </span>
              </div>

              <div className="flex space-x-3 mt-6">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShareModalOpen(false)}
                >
                  Close
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => {
                    copyToClipboard(getShareUrl(currentShare.id));
                    setShareModalOpen(false);
                  }}
                >
                  Copy & Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
