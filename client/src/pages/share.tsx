import { copyText } from "@/lib/clipboard";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Share2, Download, Copy, Clock, FileText, Image, File, AlertCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface ShareItem {
  id: string;
  type: 'text' | 'file';
  title: string;
  content?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  expiresAt: number;
  autoExpire: boolean;
}

export default function SharePage() {
  const { id } = useParams();
  const { toast } = useToast();

  const { data: share, isLoading, error } = useQuery<ShareItem>({
    queryKey: ["/api/shares", id],
  });

  const copyToClipboard = async (text: string) => {
    try {
      await copyText(text);
      toast({
        title: "Copied to clipboard!",
        description: "The content has been copied to your clipboard.",
      });
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Please copy the content manually.",
        variant: "destructive",
      });
    }
  };

  const downloadFile = () => {
    if (share && share.type === 'file') {
      window.open(`/api/shares/${share.id}/download`, '_blank');
    }
  };

  const getTimeRemaining = (expiresAt: number) => {
    const now = Date.now();
    const remaining = expiresAt - now;
    if (remaining <= 0) return "Expired";
    
    const minutes = Math.floor(remaining / (1000 * 60));
    if (minutes < 60) return `${minutes} minutes`;
    
    const hours = Math.floor(minutes / 60);
    return `${hours} hours ${minutes % 60} minutes`;
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  const getFileIcon = (type: string, mimeType?: string) => {
    if (type === 'text') return <FileText className="w-8 h-8" />;
    if (mimeType?.startsWith('image/')) return <Image className="w-8 h-8" />;
    return <File className="w-8 h-8" />;
  };

  const isImageFile = (mimeType?: string) => {
    return mimeType?.startsWith('image/') && 
           (mimeType.includes('jpeg') || mimeType.includes('jpg') || 
            mimeType.includes('png') || mimeType.includes('gif') || 
            mimeType.includes('webp') || mimeType.includes('svg'));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-gray-600">Loading share...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !share) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6">
            <div className="text-center">
              <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Share Not Found</h1>
              <p className="text-gray-600 mb-4">
                This share may have expired or been removed.
              </p>
              <Button onClick={() => window.location.href = '/'}>
                Go to Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isExpired = share.expiresAt < Date.now();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Share2 className="w-4 h-4 text-primary-foreground" />
              </div>
              <h1 className="text-xl font-semibold text-gray-900">LocalShare</h1>
            </div>
            <Button variant="outline" onClick={() => window.location.href = '/'}>
              Back to Home
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="w-full">
          <CardContent className="p-8">
            {/* Share Header */}
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center space-x-4">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                  share.type === 'text' ? 'bg-blue-100' : 
                  isImageFile(share.mimeType) ? 'bg-emerald-100' : 'bg-amber-100'
                }`}>
                  <div className={`${
                    share.type === 'text' ? 'text-blue-500' : 
                    isImageFile(share.mimeType) ? 'text-emerald-500' : 'text-amber-500'
                  }`}>
                    {getFileIcon(share.type, share.mimeType)}
                  </div>
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{share.title}</h1>
                  <div className="flex items-center space-x-3 mt-2">
                    <Badge variant={share.type === 'text' ? 'default' : 'secondary'}>
                      {share.type === 'text' ? 'Text' : 'File'}
                    </Badge>
                    {share.fileSize && (
                      <span className="text-sm text-gray-500">
                        {formatFileSize(share.fileSize)}
                      </span>
                    )}
                    <div className="flex items-center space-x-1 text-sm text-gray-500">
                      <Clock className="w-4 h-4" />
                      <span>
                        {isExpired ? 'Expired' : `Expires in ${getTimeRemaining(share.expiresAt)}`}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {isExpired && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="w-5 h-5 text-red-500" />
                  <p className="text-red-700 font-medium">This share has expired</p>
                </div>
                <p className="text-red-600 text-sm mt-1">
                  The shared content is no longer accessible.
                </p>
              </div>
            )}

            {!isExpired && (
              <>
                {/* Content */}
                {share.type === 'text' && share.content && (
                  <div className="mb-6">
                    <div className="bg-gray-50 rounded-lg p-4 border">
                      <pre className="whitespace-pre-wrap font-mono text-sm text-gray-900">
                        {share.content}
                      </pre>
                    </div>
                    <div className="flex justify-end mt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(share.content!)}
                      >
                        <Copy className="w-4 h-4 mr-2" />
                        Copy Text
                      </Button>
                    </div>
                  </div>
                )}

                {share.type === 'file' && (
                  <div className="mb-6">
                    {isImageFile(share.mimeType) && (
                      <div className="bg-gray-50 rounded-lg p-4 text-center mb-4">
                        <img
                          src={`/api/shares/${share.id}/download`}
                          alt={share.fileName}
                          className="max-w-full max-h-96 mx-auto rounded-lg shadow-sm"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                          {getFileIcon(share.type, share.mimeType)}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{share.fileName}</p>
                          <p className="text-sm text-gray-500">
                            {share.mimeType} • {formatFileSize(share.fileSize)}
                          </p>
                        </div>
                      </div>
                      <Button onClick={downloadFile}>
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-center space-x-4">
                  <Button
                    variant="outline"
                    onClick={() => copyToClipboard(window.location.href)}
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    Copy Link
                  </Button>
                  <Button onClick={() => window.location.href = '/'}>
                    Create New Share
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
